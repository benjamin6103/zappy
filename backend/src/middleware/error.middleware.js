const logger = require('../config/logger');

class AppError extends Error {
  constructor(status, message, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const errorMiddleware = (error, req, res, _next) => {
  const status = error?.status || 500;
  const message = error?.message || 'Internal server error';

  logger.error(`[${req.method} ${req.path}] ${message}`, error);

  res.status(status).json({
    error: {
      message,
      code: error?.code,
      details: error?.details,
      timestamp: new Date().toISOString(),
    },
  });
};

module.exports = { AppError, errorMiddleware };
