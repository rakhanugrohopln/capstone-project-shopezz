import { connectDB, disconnectDB } from '../config/db.js';
import { initializeAndSeedDatabase } from './seedLib.js';

async function run() {
  await connectDB();
  await initializeAndSeedDatabase();
  await disconnectDB();
  process.exit(0);
}

run().catch((err) => {
  console.error('[ShopEZ Seed Error]', err);
  process.exit(1);
});
