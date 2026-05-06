export const logger = {
  info: (...args: unknown[]) => console.log(...args),
  warn: (...args: unknown[]) => console.warn(...args),
  error: (...args: unknown[]) => console.error(...args),
};

export const pinoHttpMiddleware = () => (_req: unknown, _res: unknown, next: () => void) => next();