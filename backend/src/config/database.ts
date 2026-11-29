import mongoose, { type Connection } from "mongoose";
import { type Env, getEnv } from "./env";
import { logger } from "./logger";
import {
  ActivityLogModel,
  EnquiryModel,
  LeadModel,
  LocationModel,
  PropertyModel,
  SiteVisitModel,
  UserModel,
} from "../models";
import { safeErrorMessage } from "../utils/redact";

export type DatabaseState =
  | "not_configured"
  | "disconnected"
  | "connecting"
  | "connected"
  | "disconnecting";

export interface DatabaseHealth {
  configured: boolean;
  status: "ready" | "unavailable" | "not_configured";
  state: DatabaseState;
}

let connectionPromise: Promise<Connection | null> | null = null;
let listenersAttached = false;

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function withTimeout<T>(promise: Promise<T>, milliseconds: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), milliseconds);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function attachConnectionListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("connected", () => {
    logger.info({ database: mongoose.connection.name }, "MongoDB connection established");
  });

  mongoose.connection.on("reconnected", () => {
    logger.warn({ database: mongoose.connection.name }, "MongoDB connection re-established");
  });

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB connection disconnected");
  });

  mongoose.connection.on("error", (error: Error) => {
    logger.error({ errorMessage: safeErrorMessage(error) }, "MongoDB connection error");
  });
}

function connectOptions(env: Env): mongoose.ConnectOptions {
  return {
    appName: "sma-real-estates-api",
    dbName: env.MONGODB_DB_NAME,
    maxPoolSize: env.DB_MAX_POOL_SIZE,
    minPoolSize: env.DB_MIN_POOL_SIZE,
    serverSelectionTimeoutMS: env.DB_SERVER_SELECTION_TIMEOUT_MS,
    connectTimeoutMS: env.DB_CONNECT_TIMEOUT_MS,
    socketTimeoutMS: env.DB_SOCKET_TIMEOUT_MS,
    heartbeatFrequencyMS: env.DB_HEARTBEAT_FREQUENCY_MS,
    waitQueueTimeoutMS: env.DB_WAIT_QUEUE_TIMEOUT_MS,
    bufferCommands: false,
    retryReads: true,
    retryWrites: true,
  };
}

async function connectWithRetry(env: Env): Promise<Connection> {
  const deadline = Date.now() + env.DB_MAX_RETRY_WAIT_MS;
  let attempt = 0;

  function connectionFailure(attempts: number, errorMessage: string, timedOut: boolean): Error {
    logger.error({ attempts, timedOut, errorMessage }, "MongoDB connection failed after retries");
    return new Error(
      `MongoDB connection failed after ${attempts} attempt(s); verify MONGODB_URI and network access`,
    );
  }

  while (true) {
    try {
      await mongoose.connect(env.MONGODB_URI as string, connectOptions(env));
      return mongoose.connection;
    } catch (error) {
      attempt += 1;
      const attempts = attempt - 1;
      const errorMessage = safeErrorMessage(error);
      const timedOut = Date.now() >= deadline;

      if (attempt > env.DB_RETRY_ATTEMPTS || timedOut) {
        throw connectionFailure(attempts, errorMessage, timedOut);
      }

      const delay = Math.min(env.DB_RETRY_DELAY_MS, Math.max(0, deadline - Date.now()));
      if (!delay) {
        throw connectionFailure(attempts, errorMessage, true);
      }

      logger.warn(
        { attempt, nextRetryInMs: delay, errorMessage },
        "MongoDB connection attempt failed",
      );
      await wait(delay);
    }
  }
}

export function getDatabaseState(): DatabaseState {
  const env = getEnv();
  if (!env.MONGODB_URI) return "not_configured";

  switch (mongoose.connection.readyState) {
    case 1:
      return "connected";
    case 2:
      return "connecting";
    case 3:
      return "disconnecting";
    default:
      return "disconnected";
  }
}

export function isDatabaseConnected(): boolean {
  return getDatabaseState() === "connected";
}

export function getDatabaseConnection(): Connection {
  if (!isDatabaseConnected()) {
    throw new Error("MongoDB is not connected");
  }
  return mongoose.connection;
}

export function getDatabaseHealth(): DatabaseHealth {
  const env = getEnv();
  const state = getDatabaseState();

  if (!env.MONGODB_URI || state === "not_configured") {
    return { configured: false, status: "not_configured", state: "not_configured" };
  }

  return {
    configured: true,
    status: state === "connected" ? "ready" : "unavailable",
    state,
  };
}

export async function pingDatabase(): Promise<boolean> {
  const env = getEnv();
  if (!isDatabaseConnected()) return false;

  const admin = mongoose.connection.db?.admin();
  if (!admin) return false;

  try {
    await withTimeout(
      admin.ping(),
      env.DB_HEALTH_TIMEOUT_MS,
      "MongoDB health check timed out",
    );
    return true;
  } catch (error) {
    logger.warn({ errorMessage: safeErrorMessage(error) }, "MongoDB health check failed");
    return false;
  }
}

export async function getRuntimeDatabaseHealth(): Promise<DatabaseHealth> {
  const health = getDatabaseHealth();
  if (health.status !== "ready") return health;

  return {
    ...health,
    status: (await pingDatabase()) ? "ready" : "unavailable",
  };
}

export async function connectDatabase(): Promise<Connection | null> {
  const env = getEnv();

  if (!env.MONGODB_URI) {
    if (env.NODE_ENV === "test") {
      logger.warn("MONGODB_URI is not configured; database features are disabled for tests");
      return null;
    }
    throw new Error("MONGODB_URI is required; configure backend/.env before starting the API");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  attachConnectionListeners();
  connectionPromise = connectWithRetry(env);

  try {
    return await connectionPromise;
  } finally {
    connectionPromise = null;
  }
}

export function assertModelsUseConnection(): void {
  const connection = mongoose.connection;
  const models = [
    UserModel,
    PropertyModel,
    EnquiryModel,
    LeadModel,
    SiteVisitModel,
    LocationModel,
    ActivityLogModel,
  ];

  for (const model of models) {
    if (model.db !== connection) {
      throw new Error(`${model.modelName} is bound to a different MongoDB connection`);
    }
  }
}

export async function ensureDatabaseIndexes(): Promise<void> {
  const connection = await connectDatabase();
  if (!connection) return;

  assertModelsUseConnection();

  await Promise.all([
    UserModel.createIndexes(),
    PropertyModel.createIndexes(),
    EnquiryModel.createIndexes(),
    LeadModel.createIndexes(),
    SiteVisitModel.createIndexes(),
    LocationModel.createIndexes(),
    ActivityLogModel.createIndexes(),
  ]);

  logger.info("MongoDB indexes verified");
}

export async function initializeDatabase(): Promise<Connection | null> {
  const connection = await connectDatabase();
  if (!connection) return null;

  await ensureDatabaseIndexes();
  return connection;
}

export async function disconnectDatabase(): Promise<void> {
  if (connectionPromise) {
    try {
      await connectionPromise;
    } catch {
      logger.warn("MongoDB connection attempt was still failing during shutdown");
    }
  }

  await mongoose.disconnect();
  logger.info("MongoDB connection closed");
}
