import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;

export async function connectDB(uriOverride) {
  const uri = uriOverride || env.mongoUri;
  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return mongoose.connection;
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    dbName: uriOverride ? undefined : env.mongoDbName,
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 45000,
  });

  isConnected = true;
  mongoose.connection.on('disconnected', () => {
    isConnected = false;
  });
  mongoose.connection.on('reconnected', () => {
    isConnected = true;
  });

  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
  }
}

export function getDbHealth() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    status: states[mongoose.connection.readyState] || 'unknown',
    connected: mongoose.connection.readyState === 1,
    dbName: mongoose.connection.name || env.mongoDbName,
  };
}
