require('dotenv').config();

const env = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/branes',
  mongoMaxPoolSize: parseInt(process.env.MONGO_POOL_SIZE || '10', 10),
  mongoMinPoolSize: parseInt(process.env.MONGO_MIN_POOL_SIZE || '2', 10),
  mongoMaxRetries: parseInt(process.env.MONGO_MAX_RETRIES || '5', 10),
  mongoRetryDelay: parseInt(process.env.MONGO_RETRY_DELAY || '3000', 10),
  clerkSecretKey: process.env.CLERK_SECRET_KEY || '',
  frontendUrl: process.env.FRONTEND_URL || 'exp://localhost:8081',
  logLevel: process.env.LOG_LEVEL || 'info',
  mpesaWebhookSecret: process.env.MPESA_WEBHOOK_SECRET || '',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
};

module.exports = env;
module.exports.env = env;
