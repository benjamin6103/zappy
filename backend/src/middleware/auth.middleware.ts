import { Request, Response, NextFunction } from 'express';
import { clerkClient } from '@clerk/express';
import logger from '../config/logger';

export interface AuthRequest extends Request {
  auth?: {
    userId: string;
    sessionId?: string;
    orgId?: string;
    orgSlug?: string;
    orgRole?: string;
    claims?: Record<string, any>;
  };
}

/**
 * Middleware to verify Clerk authentication tokens
 * Extracts userId from Bearer token or Clerk session
 */
export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      res.status(401).json({ error: 'Missing authorization header' });
      return;
    }

    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : authHeader;

    try {
      // Verify token with Clerk
      const session = await clerkClient.verifyToken(token);
      
      if (!session || !session.sub) {
        res.status(401).json({ error: 'Invalid or expired token' });
        return;
      }

      // Attach user info to request
      req.auth = {
        userId: session.sub,
        claims: session,
      };

      logger.debug(`Authenticated user: ${session.sub}`);
      next();
    } catch (tokenError) {
      logger.warn('Token verification failed', tokenError);
      res.status(401).json({ error: 'Invalid token' });
    }
  } catch (error) {
    logger.error('Auth middleware error', error);
    res.status(500).json({ error: 'Authentication error' });
  }
};

/**
 * Optional auth middleware - doesn't fail if token is missing
 */
export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      
      try {
        const session = await clerkClient.verifyToken(token);
        if (session && session.sub) {
          req.auth = {
            userId: session.sub,
            claims: session,
          };
        }
      } catch (error) {
        logger.debug('Optional auth token invalid, continuing as unauthenticated', error);
      }
    }
    
    next();
  } catch (error) {
    logger.error('Optional auth middleware error', error);
    next();
  }
};
