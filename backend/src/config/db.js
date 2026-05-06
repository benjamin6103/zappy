const mongoose = require('mongoose');
const env = require('./env');
const logger = require('./logger');

const connectDB = async () => {
  let retries = 0;

  while (retries < env.mongoMaxRetries) {
    try {
      await mongoose.connect(env.mongoUri, {
        maxPoolSize: env.mongoMaxPoolSize,
        minPoolSize: env.mongoMinPoolSize,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      logger.info('MongoDB connected successfully');
      return;
    } catch (error) {
      retries += 1;
      logger.warn(`MongoDB connection attempt ${retries}/${env.mongoMaxRetries} failed`);
      if (retries >= env.mongoMaxRetries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, env.mongoRetryDelay));
    }
  }
};

module.exports = { connectDB, mongoose };
