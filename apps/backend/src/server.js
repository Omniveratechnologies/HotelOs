import { env } from "#/config/env.js";
import logger from "#/utils/logger.js";
import { createServer } from "node:http";
import { initSocket } from "#/config/socket.js";
import { assertProductionEnv } from "../../../scripts/validate-production-env.js";
import mongoose from "mongoose";
import { redisConnection } from "#/config/redis.js";

logger.info("SERVER: starting");

const appModule = await import("#/app.js");
logger.info("SERVER: app.js loaded");

const dbModule = await import("#/config/db.js");
logger.info("SERVER: db.js loaded");

const app = appModule.default;
const connectDB = dbModule.default;

const PORT = env.port;
const HOST = env.host;

logger.info("SERVER: connecting to MongoDB...");

let httpServer;
let io;

const gracefulShutdown = async (signal, exitCode = 0) => {
  logger.info({ signal }, "SERVER: graceful shutdown initiated");

  if (httpServer) {
    await new Promise((resolve) => {
      httpServer.close(() => {
        logger.info("SERVER: HTTP server closed");
        resolve();
      });

      // Force close after 10 seconds
      setTimeout(() => {
        logger.warn("SERVER: Forced HTTP server close after timeout");
        resolve();
      }, 10000);
    });
  }

  // Close Socket.IO before the underlying HTTP server/Redis go away.
  if (io) {
    try {
      await new Promise((resolve) => io.close(() => resolve()));
      logger.info("SERVER: Socket.IO closed");
    } catch (error) {
      logger.error(error, "SERVER: Error closing Socket.IO");
    }
  }

  // Close MongoDB connection
  try {
    await mongoose.connection.close(false);
    logger.info("SERVER: MongoDB connection closed");
  } catch (error) {
    logger.error(error, "SERVER: Error closing MongoDB");
  }

  // Close Redis connection
  try {
    await redisConnection.quit();
    logger.info("SERVER: Redis connection closed");
  } catch (error) {
    logger.error(error, "SERVER: Error closing Redis");
  }

  logger.info("SERVER: graceful shutdown complete");
  process.exit(exitCode);
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Never let an unhandled rejection/exception silently kill or corrupt the
// process; log with full context and shut down cleanly so the orchestrator
// can restart it.
process.on("unhandledRejection", (reason, promise) => {
  logger.fatal({ err: reason, promise }, "SERVER: unhandled rejection");
  gracefulShutdown("unhandledRejection", 1);
});
process.on("uncaughtException", (error) => {
  logger.fatal(error, "SERVER: uncaught exception");
  gracefulShutdown("uncaughtException", 1);
});

try {
  // Fail fast before any external connection is opened: an incomplete or
  // insecure production env must never bring up a half-configured server.
  if (env.nodeEnv === "production") {
    // Frontend build-time env files are not part of the backend runtime image;
    // those are validated separately by deploy.js before the frontend build.
    assertProductionEnv({ checkFrontendFiles: false });
    logger.info("Production environment validation passed");
  }

  await connectDB();

  logger.info("SERVER: MongoDB connected");

  const { loadPlatformGatewayConfig } =
    await import("#/config/platformGateway.js");
  await loadPlatformGatewayConfig();

  const { seedDefaultSubscriptionPlans } =
    await import("#/modules/subscriptions/index.js");
  await seedDefaultSubscriptionPlans();

  httpServer = createServer(app);
  io = initSocket(httpServer);
  httpServer.listen(PORT, HOST, () => {
    logger.info({ port: PORT, host: HOST }, "SERVER: running");
    logger.info(`http://${HOST}:${PORT}`);
    logger.info(`http://localhost:${PORT}`);
  });
} catch (error) {
  logger.error(error, "SERVER ERROR");
  process.exit(1);
}
