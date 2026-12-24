import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import mongoose from 'mongoose';
import path from 'path';
import { env } from './config/env.js';
import { getDbHealth } from './config/db.js';
import {
  attachGuestSession,
  csrfProtection,
} from './middleware/sessionAndCsrf.js';
import { generalApiLimiter } from './middleware/rateLimiters.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import storeRoutes from './routes/storeRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

export function createApp() {
  const app = express();
  // Trust only loopback and private Docker bridge reverse proxies (not arbitrary public hops)
  app.set('trust proxy', ['loopback', 'linklocal', 'uniquelocal']);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );

  const allowedOrigins = new Set(env.clientOrigins);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin) || /^http:\/\/(localhost|127\.0\.0\.1):(5173|5174)$/.test(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'Idempotency-Key'],
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  // Persistent MongoDB session store for administrator authentication
  const sessionStore = MongoStore.create({
    clientPromise: Promise.resolve().then(() => mongoose.connection.getClient()),
    dbName: env.mongoDbName,
    collectionName: 'sessions',
    ttl: Math.round(env.sessionTtlHours * 3600),
    autoRemove: 'native',
  });

  app.use(
    session({
      name: 'shopez_admin_sid',
      secret: env.sessionSecret,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      proxy: true,
      store: sessionStore,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        // Automatically sets Secure on HTTPS (Cloudflare Tunnel) while keeping localhost HTTP functional
        secure: env.cookieSecure ? true : 'auto',
        maxAge: env.sessionTtlHours * 60 * 60 * 1000,
        path: '/',
      },
    })
  );

  app.use(attachGuestSession);
  app.use('/api', generalApiLimiter);

  // Serve uploaded product/banner media cleanly
  app.use(
    '/uploads',
    express.static(path.resolve(env.uploadsDir), {
      dotfiles: 'ignore',
      maxAge: '7d',
    })
  );

  // Public health check endpoint
  app.get('/api/health', (_req, res) => {
    const db = getDbHealth();
    const ok = db.connected;
    res.status(ok ? 200 : 503).json({
      status: ok ? 'ok' : 'degraded',
      application: 'ShopEZ: One-Stop Shop for Online Purchases',
      database: db.status,
      dbName: db.dbName,
      timezone: env.timezone,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', csrfProtection);
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', storeRoutes);

  app.use('/api/*', notFoundHandler);
  app.use(errorHandler);

  return app;
}
