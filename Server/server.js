import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { initializeAndSeedDatabase } from './scripts/seedLib.js';

async function bootstrap() {
  try {
    await connectDB();
    console.log(`[ShopEZ] Connected to MongoDB database: ${env.mongoDbName}`);

    await initializeAndSeedDatabase();

    const app = createApp();
    const server = app.listen(env.port, env.host, () => {
      console.log(`[ShopEZ] API server listening on http://${env.host}:${env.port}`);
    });

    const shutdown = async (signal) => {
      console.log(`[ShopEZ] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('[ShopEZ] Fatal startup error:', err.message);
    process.exit(1);
  }
}

bootstrap();
