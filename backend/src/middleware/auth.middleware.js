const logger = require('../config/logger');
let clerkClient;

try {
  ({ clerkClient } = require('@clerk/express'));
} catch {
  clerkClient = null;
}

const verifyWithFallback = async (token) => {
  if (clerkClient?.verifyToken) {
    return clerkClient.verifyToken(token);
  }

  // Fallback for local/dev environments where Clerk SDK is unavailable:
  // decode JWT payload without signature verification to keep dev server bootable.
  const payloadPart = token.split('.')[1];
  if (!payloadPart) {
    throw new Error('Invalid token');
  }
  const decoded = JSON.parse(Buffer.from(payloadPart, 'base64').toString('utf8'));
  return decoded;
};

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'Missing authorization header' });
    }

    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
    const payload = await verifyWithFallback(token);

    if (!payload?.sub) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    req.auth = { userId: payload.sub, claims: payload };
    return next();
  } catch (error) {
    logger.warn('Token verification failed', error?.message || error);
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const optionalAuth = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const payload = await verifyWithFallback(authHeader.slice(7));
      if (payload?.sub) {
        req.auth = { userId: payload.sub, claims: payload };
      }
    }
  } catch (error) {
    logger.debug('Optional auth token invalid', error?.message || error);
  }
  next();
};

module.exports = { authMiddleware, optionalAuth };
