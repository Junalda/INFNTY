export const logger = {
  info(message: string, context?: Record<string, unknown>) {
    if (process.env.NODE_ENV === 'test') return;
    console.log(`[INFNTY] ${message}`, context ?? '');
  },
  warn(message: string, context?: Record<string, unknown>) {
    console.warn(`[INFNTY] ${message}`, context ?? '');
  },
  error(message: string, context?: Record<string, unknown>) {
    console.error(`[INFNTY] ${message}`, context ?? '');
  }
};
