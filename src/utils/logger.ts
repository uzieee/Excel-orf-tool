import config from "@/config/config";

type LogLevel = "debug" | "info" | "warn" | "error";

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

class Logger {
  private currentLevel: LogLevel;
  private enabled: boolean;

  constructor() {
    this.currentLevel = config.logging.level;
    this.enabled = config.logging.enabled;
  }

  private shouldLog(level: LogLevel): boolean {
    return this.enabled && LOG_LEVELS[level] >= LOG_LEVELS[this.currentLevel];
  }

  private sanitize(data: any): any {
    if (typeof data === "string") {
      return data;
    }

    if (Array.isArray(data)) {
      return data.map((item) => this.sanitize(item));
    }

    if (data && typeof data === "object") {
      const sanitized: any = {};
      for (const [key, value] of Object.entries(data)) {
        const lowerKey = key.toLowerCase();

        if (
          lowerKey.includes("token") ||
          lowerKey.includes("bearer") ||
          lowerKey.includes("password") ||
          lowerKey.includes("secret") ||
          lowerKey.includes("key") ||
          lowerKey.includes("uuid") ||
          lowerKey.includes("_id")
        ) {
          sanitized[key] = "[REDACTED]";
        } else {
          sanitized[key] = this.sanitize(value);
        }
      }
      return sanitized;
    }

    return data;
  }

  debug(message: string, data?: any): void {
    if (this.shouldLog("debug")) {
      console.debug(`[ORF DEBUG] ${message}`, data ? this.sanitize(data) : "");
    }
  }

  info(message: string, data?: any): void {
    if (this.shouldLog("info")) {
      console.info(`[ORF INFO] ${message}`, data ? this.sanitize(data) : "");
    }
  }

  warn(message: string, data?: any): void {
    if (this.shouldLog("warn")) {
      console.warn(`[ORF WARN] ${message}`, data ? this.sanitize(data) : "");
    }
  }

  error(message: string, error?: any): void {
    if (this.shouldLog("error")) {
      const sanitizedError =
        error instanceof Error
          ? { message: error.message, stack: error.stack }
          : this.sanitize(error);
      console.error(`[ORF ERROR] ${message}`, sanitizedError);
    }
  }
}

export default new Logger();

