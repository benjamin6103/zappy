const rateLimit = require('express-rate-limit');
const logger = require('../config/logger');

const buildLimiter = (windowMs, max, code, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'development',
    handler: (req, res) => {
      logger.warn(`${code} exceeded for IP: ${req.ip}`);
      res.status(429).json({ error: { code, message } });
    },
  });

const apiLimiter = buildLimiter(15 * 60 * 1000, 200, 'RATE_LIMIT_EXCEEDED', 'Too many requests');
const authLimiter = buildLimiter(15 * 60 * 1000, 20, 'AUTH_RATE_LIMIT', 'Too many auth attempts');
const paymentLimiter = buildLimiter(60 * 60 * 1000, 20, 'PAYMENT_RATE_LIMIT', 'Too many payment requests');
const transactionLimiter = buildLimiter(60 * 1000, 60, 'TRANSACTION_RATE_LIMIT', 'Too many transaction requests');

module.exports = { apiLimiter, authLimiter, paymentLimiter, transactionLimiter };
