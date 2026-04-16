import { PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger";

declare global {
  var __prismaClient__: PrismaClient | undefined;
}

export const prisma =
  global.__prismaClient__ ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "warn", "error"] : ["warn", "error"]
  });

if (process.env.NODE_ENV !== "production") {
  global.__prismaClient__ = prisma;
}

prisma
  .$connect()
  .then(() => logger.info("Connected to PostgreSQL via Prisma"))
  .catch((error) => logger.error(`Prisma connection error: ${error instanceof Error ? error.stack : String(error)}`));

