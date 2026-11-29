import "./config/env";
import type { Server } from "node:http";
import { createApp } from "./app";
import { disconnectDatabase, initializeDatabase } from "./config/database";
import { getEnv } from "./config/env";
import { logger } from "./config/logger";
import { safeErrorMessage } from "./utils/redact";

const env = getEnv();

let server: Server | undefined;
let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "API server shutdown started");

  const forcedExitTimer = setTimeout(() => {
    logger.warn("API server forced shutdown after timeout");
    process.exit(process.exitCode ?? 0);
  }, 10_000);
  forcedExitTimer.unref();

  try {
    if (server) {
      await new Promise<void>((resolve) => {
        server?.close((error) => {
          if (error) {
            logger.error({ errorMessage: safeErrorMessage(error) }, "API server shutdown failed");
            process.exitCode = 1;
          }
          resolve();
        });
      });
    }

    await disconnectDatabase();
    logger.info("API server stopped");
  } catch (error) {
    logger.error({ errorMessage: safeErrorMessage(error) }, "API server shutdown failed");
    process.exitCode = 1;
  } finally {
    clearTimeout(forcedExitTimer);
  }
}

async function start(): Promise<void> {
  if (!env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required; configure backend/.env before starting the API");
  }

  const connection = await initializeDatabase();
  if (!connection) {
    throw new Error("MongoDB connection was not established; the API will not start");
  }

  const app = createApp();
  server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, "API server listening");
  });
}

void start().catch((error: unknown) => {
  logger.fatal({ errorMessage: safeErrorMessage(error) }, "API server failed to start");
  process.exit(1);
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
