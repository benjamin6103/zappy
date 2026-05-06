import rateLimit from 'express-rate-limit';
import logger from '../config/logger';

/**
 * General API rate limiter - 100 requests per 15 minutes
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting in development
    return process.env.NODE_ENV === 'development';
  },
  handler: (req, res) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      error: {
        message: 'Too many requests',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter: req.rateLimit?.resetTime,
      },
    });
  },
});

/**
 * Strict limiter for auth endpoints - 5 requests per 15 minutes
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many login attempts, please try again later.',
  skip: (req) => process.env.NODE_ENV === 'development',
  handler: (req, res) => {
    logger.warn(`Auth rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      error: {
        message: 'Too many auth attempts',
        code: 'AUTH_RATE_LIMIT',
      },
    });
  },
});

/**
 * Limiter for payment endpoints - 10 requests per hour
 */
export const paymentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: 'Too many payment requests',
  skip: (req) => process.env.NODE_ENV === 'development',
  handler: (req, res) => {
    logger.warn(`Payment rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      error: {
        message: 'Too many payment requests',
        code: 'PAYMENT_RATE_LIMIT',
      },
    });
  },
});

/**
 * Limiter for transaction endpoints - 20 requests per minute
 */
export const transactionLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  skip: (req) => process.env.NODE_ENV === 'development',
  handler: (req, res) => {
    logger.warn(`Transaction rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      error: {
        message: 'Too many transaction requests',
        code: 'TRANSACTION_RATE_LIMIT',
      },
    });
  },
});
