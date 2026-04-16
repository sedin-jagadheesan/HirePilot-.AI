import { createServer } from "http";
import app from "./app";
import { prisma } from "./config/database";
import { env } from "./config/environment";
import { redis } from "./config/redis";
import { initializeSocket } from "./socket";
import { logger } from "./utils/logger";

const server = createServer(app);
initializeSocket(server);

server.listen(env.PORT, () => {
  logger.info(`Backend listening on port ${env.PORT}`);
});

async function shutdown(signal: string) {
  logger.info(`Received ${signal}. Shutting down gracefully.`);
  server.close(async () => {
    await prisma.$disconnect().catch(() => undefined);
    if (redis.status === "ready") {
      await redis.quit().catch(() => undefined);
    }
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
