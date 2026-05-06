const logger = require('../config/logger');

let startedAt = null;
let heartbeat = null;

const initWorkers = () => {
  if (startedAt) return;
  startedAt = new Date();

  heartbeat = setInterval(() => {
    logger.debug('Background workers heartbeat');
  }, 60_000);

  logger.info('Background workers initialized');
};

const shutdownWorkers = () => {
  if (heartbeat) {
    clearInterval(heartbeat);
    heartbeat = null;
  }
  logger.info('Background workers stopped');
};

const getWorkersHealth = () => ({
  initialized: Boolean(startedAt),
  startedAt: startedAt ? startedAt.toISOString() : null,
});

module.exports = {
  initWorkers,
  shutdownWorkers,
  getWorkersHealth,
};
