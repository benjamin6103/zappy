import Queue from 'bull';
import env from '../config/env';
import logger from '../config/logger';

/**
 * Job Queue Configuration
 * Uses Redis for job queue management
 */

// Create queues for different job types
export const walletQueue = new Queue('wallet-operations', env.redisUrl, {
  settings: {
    maxStalledCount: 2,
    maxStalledInterval: 5000,
    stalledInterval: 5000,
    retryProcessDelay: 5000,
  },
});

export const cryptoQueue = new Queue('crypto-operations', env.redisUrl, {
  settings: {
    maxStalledCount: 2,
    stalledInterval: 5000,
  },
});

export const chamaQueue = new Queue('chama-operations', env.redisUrl, {
  settings: {
    maxStalledCount: 2,
    stalledInterval: 5000,
  },
});

export const webhookQueue = new Queue('webhooks', env.redisUrl, {
  settings: {
    maxStalledCount: 3,
    stalledInterval: 5000,
  },
});

export const reconciliationQueue = new Queue('reconciliation', env.redisUrl, {
  settings: {
    maxStalledCount: 2,
    stalledInterval: 5000,
  },
});

// Error event handlers
const queues = [walletQueue, cryptoQueue, chamaQueue, webhookQueue, reconciliationQueue];

queues.forEach((queue) => {
  queue.on('error', (error) => {
    logger.error(`Queue error in ${queue.name}:`, error);
  });

  queue.on('failed', (job, error) => {
    logger.error(`Job failed in ${queue.name}:`, {
      jobId: job.id,
      error: error.message,
      attempts: job.attemptsMade,
    });
  });

  queue.on('completed', (job) => {
    logger.debug(`Job completed in ${queue.name}:`, { jobId: job.id });
  });
});

// Graceful shutdown
export const closeQueues = async () => {
  await Promise.all(queues.map((queue) => queue.close()));
  logger.info('All queues closed');
};

export default {
  walletQueue,
  cryptoQueue,
  chamaQueue,
  webhookQueue,
  reconciliationQueue,
};
