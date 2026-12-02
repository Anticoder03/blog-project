import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDB(uri = config.mongoUri) {
  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.info(
    `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`,
  );

  return connection;
}
