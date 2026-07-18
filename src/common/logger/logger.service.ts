import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class LoggerService {
  debug(message: string, context?: string): void {
    if (
      process.env.NODE_ENV === 'development' ||
      process.env.LOG_LEVEL === 'debug'
    ) {
      Logger.debug(message, context);
    }
  }

  log(message: string, context?: string): void {
    Logger.log(message, context);
  }

  warn(message: string, context?: string): void {
    Logger.warn(message, context);
  }

  error(message: string, trace?: string, context?: string): void {
    Logger.error(message, trace, context);
  }
}
