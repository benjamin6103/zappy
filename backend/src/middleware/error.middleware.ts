import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';

export interface ApiError {
  status: number;
  message: string;
  code?: string;
  details?: any;
  timestamp: string;
}

export interface ErrorRequest extends Request {
  error?: ApiError;
}

/**
 * Custom error class for consistent error handling
 */
export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/**
 * Global error handling middleware
 */
export const errorMiddleware = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const timestamp = new Date().toISOString();

  // Default error object
  let apiError: ApiError = {
    status: 500,
    message: 'Internal server error',
    timestamp,
  };

  // Handle AppError
  if (error instanceof AppError) {
    apiError.status = error.status;
    apiError.message = error.message;
    apiError.code = error.code;
    apiError.details = error.details;
  }
  // Handle Mongoose validation errors
  else if (error.name === 'ValidationError') {
    apiError.status = 400;
    apiError.message = 'Validation error';
    apiError.code = 'VALIDATION_ERROR';
    apiError.details = Object.values(error.errors).map((err: any) => ({
      field: err.path,
      message: err.message,
    }));
  }
  // Handle Mongoose cast errors
  else if (error.name === 'CastError') {
    apiError.status = 400;
    apiError.message = 'Invalid ID format';
    apiError.code = 'INVALID_ID';
  }
  // Handle duplicate key errors
  else if (error.code === 11000) {
    const field = Object.keys(error.keyPattern)[0];
    apiError.status = 409;
    apiError.message = `Duplicate value for field: ${field}`;
    apiError.code = 'DUPLICATE_KEY';
    apiError.details = { field, value: error.keyValue[field] };
  }
  // Handle JWT errors
  else if (error.name === 'JsonWebTokenError') {
    apiError.status = 401;
    apiError.message = 'Invalid token';
    apiError.code = 'INVALID_TOKEN';
  }
  // Handle JWT expiration
  else if (error.name === 'TokenExpiredError') {
    apiError.status = 401;
    apiError.message = 'Token expired';
    apiError.code = 'TOKEN_EXPIRED';
  }
  // Handle standard errors
  else if (error instanceof Error) {
    logger.error(`Unhandled error: ${error.message}`, error);
    apiError.message = error.message || 'An error occurred';
  }

  // Log error
  logger.error(`[${req.method} ${req.path}] ${apiError.message}`, {
    status: apiError.status,
    code: apiError.code,
    error: error instanceof Error ? error.message : error,
  });

  // Send response
  res.status(apiError.status).json({
    error: {
      message: apiError.message,
      code: apiError.code,
      details: apiError.details,
      timestamp: apiError.timestamp,
    },
  });
};

/**
 * Async route wrapper to catch errors
 */
export const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
