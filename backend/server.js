const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');

// Load environment variables
require('dotenv').config();

// Import config and middleware
const env = require('./src/config/env').env || require('./src/config/env').default;
const logger = require('./src/config/logger').logger || require('./src/config/logger').default;
const { connectDB } = require('./src/config/db');
const { authMiddleware } = require('./src/middleware/auth.middleware');
const { errorMiddleware } = require('./src/middleware/error.middleware');
const { apiLimiter, authLimiter, paymentLimiter, transactionLimiter } = require('./src/middleware/rateLimit.middleware');
const { initWorkers, shutdownWorkers, getWorkersHealth } = require('./src/jobs/runtime');

// Initialize Express app
const app = express();
const port = env.port || 3000;

// ==================== MIDDLEWARE ====================

// Security middleware
app.use(helmet());
app.use(cors({
  origin: [env.frontendUrl, 'http://localhost:8081', 'exp://localhost:8081'],
  credentials: true,
}));

// Logging
app.use(morgan('dev'));

// Body parsing
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());

// Rate limiting
app.use('/api/', apiLimiter);

// ==================== DATABASE CONNECTION ====================

connectDB().catch(error => {
  logger.error('Failed to connect to database', error);
  process.exit(1);
});
initWorkers();

// ==================== HEALTH CHECK ====================

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Branes Backend API v1.0',
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (req, res) => {
  const mongooseState = mongoose.connection.readyState;
  const isConnected = mongooseState === 1;
  const workers = getWorkersHealth();

  res.status(isConnected ? 200 : 503).json({
    status: isConnected ? 'healthy' : 'unhealthy',
    database: isConnected ? 'connected' : 'disconnected',
    workers,
    timestamp: new Date().toISOString(),
  });
});

// ==================== API ROUTES ====================

// Wallet routes
app.use('/api/wallet', authMiddleware, paymentLimiter, require('./src/routes/walletRoutes'));

// Transaction routes
app.use('/api/transactions', authMiddleware, transactionLimiter, require('./src/routes/transactionRoutes'));

// Investment routes
app.use('/api/investments', authMiddleware, paymentLimiter, require('./src/routes/investmentRoutes'));

// Chama routes
app.use('/api/chamas', authMiddleware, transactionLimiter, require('./src/routes/chamaRoutes'));

// Crypto routes
app.use('/api/crypto', require('./src/routes/cryptoRoutes'));

// AI routes
app.use('/api/ai', authLimiter, require('./src/routes/aiRoutes'));

// M-Pesa routes (webhook endpoints - no auth required)
app.use('/api/mpesa', paymentLimiter, require('./src/routes/mpesaRoutes'));

// ==================== ERROR HANDLING ====================

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: {
      message: 'Route not found',
      path: req.path,
      method: req.method,
    },
  });
});

// Global error handler (must be last)
app.use(errorMiddleware);

// ==================== SERVER STARTUP ====================

const server = app.listen(port, () => {
  logger.info(`✓ Branes Backend running on port ${port}`);
  logger.info(`Environment: ${env.nodeEnv}`);
  logger.info(`MongoDB: ${env.mongoUri.split('@')[1] || 'local'}`);
});

// ==================== GRACEFUL SHUTDOWN ====================

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    logger.info('Server closed');
    shutdownWorkers();
    mongoose.connection.close(false, () => {
      logger.info('MongoDB connection closed');
      process.exit(0);
    });
  });
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully...');
  server.close(() => {
    logger.info('Server closed');
    shutdownWorkers();
    mongoose.connection.close(false, () => {
      logger.info('MongoDB connection closed');
      process.exit(0);
    });
  });
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Rejection:', err);
  process.exit(1);
});

module.exports = app;