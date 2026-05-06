import { appConfig } from "./appConfig";
import type { LoggerConfig } from "./types";

export const loggerConfig: LoggerConfig = {
  level: appConfig.logger.level,
  base: {
    service: appConfig.logger.serviceName,
    env: appConfig.nodeEnv,
  },
  timestamp: () => new Date().toISOString(),
};