import dotenv from 'dotenv';

dotenv.config();

export const env = {
  // Server
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // MongoDB
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/branes',
  mongoMaxPoolSize: parseInt(process.env.MONGO_POOL_SIZE || '10', 10),
  mongoMinPoolSize: parseInt(process.env.MONGO_MIN_POOL_SIZE || '2', 10),
  mongoMaxRetries: parseInt(process.env.MONGO_MAX_RETRIES || '5', 10),
  mongoRetryDelay: parseInt(process.env.MONGO_RETRY_DELAY || '3000', 10),
  
  // Clerk Auth
  clerkSecretKey: process.env.CLERK_SECRET_KEY || '',
  clerkPublishableKey: process.env.CLERK_PUBLISHABLE_KEY || '',
  
  // Payment Gateways
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  
  // M-Pesa
  mpesaConsumerKey: process.env.MPESA_CONSUMER_KEY || '',
  mpesaConsumerSecret: process.env.MPESA_CONSUMER_SECRET || '',
  mpesaShortcode: process.env.MPESA_SHORTCODE || '174379',
  mpesaPasskey: process.env.MPESA_PASSKEY || '',
  mpesaInitiatorName: process.env.MPESA_INITIATOR_NAME || '',
  mpesaInitiatorPassword: process.env.MPESA_INITIATOR_PASSWORD || '',
  mpesaEnvironment: process.env.MPESA_ENVIRONMENT || 'sandbox',
  
  // AI/OpenAI
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o',
  
  // Redis (for queue)
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  
  // Server URLs
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  frontendUrl: process.env.FRONTEND_URL || 'exp://localhost:8081',
  
  // Crypto
  coinMarketCapApiKey: process.env.COINMARKETCAP_API_KEY || '',
  web3ProviderUrl: process.env.WEB3_PROVIDER_URL || 'https://eth-mainnet.g.alchemy.com/v2/...',
  
  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',
};

// Validate required env vars
const requiredEnvVars = [
  'CLERK_SECRET_KEY',
  'STRIPE_SECRET_KEY',
  'MPESA_CONSUMER_KEY',
  'MPESA_CONSUMER_SECRET',
  'MPESA_PASSKEY',
  'OPENAI_API_KEY',
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.warn(`Warning: ${envVar} is not set`);
  }
}

export default env;
