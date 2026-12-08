import mongoose from 'mongoose';
import { env } from '../Config/env.config';

export const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(env.dbUri);
    console.log('MongoDB connected');
  } catch (error: any) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
};
