import mongoose from 'mongoose';
import env from './env';
import logger from './logger';

export const connectDB = async (): Promise<void> => {
  let retries = 0;
  const maxRetries = env.mongoMaxRetries;
  const retryDelay = env.mongoRetryDelay;

  while (retries < maxRetries) {
    try {
      await mongoose.connect(env.mongoUri, {
        maxPoolSize: env.mongoMaxPoolSize,
        minPoolSize: env.mongoMinPoolSize,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      logger.info('✓ MongoDB connected successfully');

      // Handle connection events
      mongoose.connection.on('disconnected', () => {
        logger.warn('MongoDB disconnected');
      });

      mongoose.connection.on('error', (error) => {
        logger.error('MongoDB connection error:', error);
      });

      return;
    } catch (error) {
      retries++;
      logger.warn(
        `MongoDB connection attempt ${retries}/${maxRetries} failed. Retrying in ${retryDelay}ms...`,
        error instanceof Error ? error.message : error
      );

      if (retries >= maxRetries) {
        logger.error('Failed to connect to MongoDB after max retries');
        process.exit(1);
      }

      await new Promise((resolve) => setTimeout(resolve, retryDelay));
    }
  }
};

export const disconnectDB = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected');
  } catch (error) {
    logger.error('Error disconnecting from MongoDB:', error);
  }
};

export default mongoose;