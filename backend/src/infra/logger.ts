/**
 * Structured JSON logger for the Tripora backend.
 * Emits logs with request ID, timestamp, module, level, and message.
 * Automatically includes request ID from AsyncLocalStorage when available.
 */

import { getRequestContext } from './request-context.middleware.js';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  level: LogLevel;
  timestamp: string;
  module: string;
  message: string;
  requestId?: string;
  [key: string]: unknown;
}

class Logger {
  private module: string;
  private requestId?: string;

  constructor(module: string, requestId?: string) {
    this.module = module;
    this.requestId = requestId;
  }

  /**
   * Create a child logger with a specific request ID.
   */
  withRequestId(requestId: string): Logger {
    return new Logger(this.module, requestId);
  }

  /**
   * Create a child logger for a specific module.
   */
  withModule(module: string): Logger {
    return new Logger(module, this.requestId);
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.emit('debug', message, meta);
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.emit('info', message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.emit('warn', message, meta);
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.emit('error', message, meta);
  }

  private emit(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    // Auto-resolve request ID from AsyncLocalStorage if not explicitly set
    const effectiveRequestId = this.requestId || getRequestContext()?.requestId;

    const entry: LogEntry = {
      level,
      timestamp: new Date().toISOString(),
      module: this.module,
      message,
      ...(effectiveRequestId && { requestId: effectiveRequestId }),
      ...meta,
    };

    const output = JSON.stringify(entry);

    switch (level) {
      case 'error':
        process.stderr.write(output + '\n');
        break;
      case 'warn':
        process.stderr.write(output + '\n');
        break;
      default:
        process.stdout.write(output + '\n');
        break;
    }
  }
}

/**
 * Create a logger instance for a given module.
 */
export function createLogger(module: string): Logger {
  return new Logger(module);
}

export { Logger };
