const env = require('./env');

const levels = { error: 0, warn: 1, info: 2, debug: 3 };
const current = levels[(env.logLevel || 'info').toLowerCase()] ?? levels.info;

const logger = {
  error(message, meta) {
    if (current >= levels.error) console.error(`[${new Date().toISOString()}] ERROR: ${message}`, meta || '');
  },
  warn(message, meta) {
    if (current >= levels.warn) console.warn(`[${new Date().toISOString()}] WARN: ${message}`, meta || '');
  },
  info(message, meta) {
    if (current >= levels.info) console.info(`[${new Date().toISOString()}] INFO: ${message}`, meta || '');
  },
  debug(message, meta) {
    if (current >= levels.debug) console.debug(`[${new Date().toISOString()}] DEBUG: ${message}`, meta || '');
  },
};

module.exports = logger;
module.exports.logger = logger;
