import env from './env';

enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG',
}

const levelOrder: { [key in LogLevel]: number } = {
  [LogLevel.ERROR]: 0,
  [LogLevel.WARN]: 1,
  [LogLevel.INFO]: 2,
  [LogLevel.DEBUG]: 3,
};

const currentLogLevel = env.logLevel.toUpperCase() as LogLevel;
const currentLevelOrder = levelOrder[currentLogLevel] || levelOrder[LogLevel.INFO];

export const logger = {
  error: (message: string, error?: any) => {
    if (currentLevelOrder >= levelOrder[LogLevel.ERROR]) {
      console.error(`[${new Date().toISOString()}] ERROR: ${message}`, error || '');
    }
  },

  warn: (message: string, data?: any) => {
    if (currentLevelOrder >= levelOrder[LogLevel.WARN]) {
      console.warn(`[${new Date().toISOString()}] WARN: ${message}`, data || '');
    }
  },

  info: (message: string, data?: any) => {
    if (currentLevelOrder >= levelOrder[LogLevel.INFO]) {
      console.info(`[${new Date().toISOString()}] INFO: ${message}`, data || '');
    }
  },

  debug: (message: string, data?: any) => {
    if (currentLevelOrder >= levelOrder[LogLevel.DEBUG]) {
      console.debug(`[${new Date().toISOString()}] DEBUG: ${message}`, data || '');
    }
  },
};

export default logger;
