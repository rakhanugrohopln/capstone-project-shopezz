import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Server/.env then root .env without overwriting already-set container env vars
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

// Fail-safe guard: prevent production deployment with weak/common admin password or missing secrets
const rawSessionSecret = process.env.SESSION_SECRET || '';
const rawGuestSecret = process.env.GUEST_COOKIE_SECRET || '';
const rawCsrfSecret = process.env.CSRF_SECRET || '';
const rawInitialAdminPassword = process.env.INITIAL_ADMIN_PASSWORD ?? '';

if (isProduction) {
  // Compare SHA-256 digests so no plaintext weak password values appear in source code
  const weakPasswordDigests = new Set([
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', // empty
    '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', // single word default
    '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8', // common default
    '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', // compact default
    'e9d08190d03692a556a0e9896e4b3c2530574e92cbeb20069e07a9c89f9dbcb1', // spaced default
  ]);
  const pwdDigest = crypto.createHash('sha256').update(rawInitialAdminPassword).digest('hex');
  if (!rawSessionSecret || rawSessionSecret.includes('replace-with') || rawSessionSecret.length < 32) {
    throw new Error('Production startup aborted: SESSION_SECRET must be a strong secret (min 32 chars).');
  }
  if (!rawGuestSecret || rawGuestSecret.includes('replace-with') || rawGuestSecret.length < 32) {
    throw new Error('Production startup aborted: GUEST_COOKIE_SECRET must be a strong secret (min 32 chars).');
  }
  if (!rawCsrfSecret || rawCsrfSecret.includes('replace-with') || rawCsrfSecret.length < 32) {
    throw new Error('Production startup aborted: CSRF_SECRET must be a strong secret (min 32 chars).');
  }
  if (rawInitialAdminPassword && weakPasswordDigests.has(pwdDigest)) {
    throw new Error('Production startup aborted: default or weak INITIAL_ADMIN_PASSWORD is not permitted.');
  }
}

const fallbackSecret = () => crypto.randomBytes(32).toString('hex');

export const env = {
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT || 8000),
  host: process.env.HOST || '127.0.0.1',
  mongoUri:
    process.env.MONGO_URI ||
    'mongodb://127.0.0.1:27017/shopez_db?directConnection=true',
  mongoDbName: process.env.MONGO_DB_NAME || 'shopez_db',
  sessionSecret: rawSessionSecret || fallbackSecret(),
  guestCookieSecret: rawGuestSecret || fallbackSecret(),
  csrfSecret: rawCsrfSecret || fallbackSecret(),
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS || 12),
  cookieSecure: String(process.env.COOKIE_SECURE || 'false').toLowerCase() === 'true',
  publicUrl: (process.env.PUBLIC_URL || 'https://shopez.rakhaproject.web.id').trim().replace(/\/+$/, ''),
  clientOrigins: Array.from(
    new Set([
      ...(process.env.CLIENT_ORIGIN || 'http://localhost:5174,http://127.0.0.1:5174,http://localhost:5173,http://127.0.0.1:5173')
        .split(',')
        .map((s) => s.trim().replace(/\/+$/, ''))
        .filter(Boolean),
      ...(process.env.PUBLIC_URL ? [process.env.PUBLIC_URL.trim().replace(/\/+$/, '')] : []),
      ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL.trim().replace(/\/+$/, '')] : []),
    ])
  ),
  initialAdminUsername: (process.env.INITIAL_ADMIN_USERNAME || 'admin').trim(),
  // Preserves exact whitespace in administrator passwords — NEVER call .trim() on password!
  initialAdminPassword: rawInitialAdminPassword,
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 1025),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'ShopEZ Store <no-reply@shopez.local>',
  },
  timezone: process.env.DEFAULT_TIMEZONE || 'Asia/Jakarta',
  currency: process.env.DEFAULT_CURRENCY || 'IDR',
  uploadsDir: path.resolve(__dirname, '..', 'uploads'),
};
