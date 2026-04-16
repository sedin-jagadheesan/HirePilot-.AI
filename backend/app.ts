import cors from "cors";
import express from "express";
import helmet from "helmet";
import { prisma } from "./config/database";
import { env } from "./config/environment";
import { ensureRedisConnection } from "./config/redis";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import analyticsRoutes from "./routes/analytics";
import aiRoutes from "./routes/ai";
import authRoutes from "./routes/auth";
import candidateRoutes from "./routes/candidate";
import emailRoutes from "./routes/email";
import interviewRoutes from "./routes/interview";
import proctoringRoutes from "./routes/proctoring";
import resultRoutes from "./routes/result";
import workflowRoutes from "./routes/workflow";
import { logger } from "./utils/logger";

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origin not allowed by CORS policy."));
    },
    credentials: true
  })
);

app.use(
  helmet({
    crossOriginResourcePolicy: false
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

app.get("/health", async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await ensureRedisConnection();

    res.json({
      status: "ok",
      services: {
        database: "connected",
        redis: "connected"
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/interview", interviewRoutes);
app.use("/api/candidate", candidateRoutes);
app.use("/api/result", resultRoutes);
app.use("/api/workflow", workflowRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/proctoring", proctoringRoutes);
app.use("/api/email", emailRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
