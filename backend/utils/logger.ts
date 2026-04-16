import { createLogger, format, transports } from "winston";

const isProduction = process.env.NODE_ENV === "production";

export const logger = createLogger({
  level: process.env.NODE_ENV === "development" ? "debug" : "info",
  format: isProduction
    ? format.combine(format.timestamp(), format.errors({ stack: true }), format.json())
    : format.combine(
        format.colorize(),
        format.timestamp({ format: "HH:mm:ss" }),
        format.printf(({ level, message, timestamp, stack }) => {
          return `${timestamp} ${level}: ${stack ?? message}`;
        })
      ),
  transports: [new transports.Console()],
  defaultMeta: {
    service: "ai-hiring-backend"
  }
});

