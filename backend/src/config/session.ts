import MongoStore from "connect-mongo";
import type { RequestHandler } from "express";
import session, { type Store } from "express-session";
import mongoose from "mongoose";
import { getAuthSecret } from "./auth";
import { isDatabaseConnected } from "./database";
import { getEnv } from "./env";
import { logger } from "./logger";

export function isCookieSecure(): boolean {
  const env = getEnv();
  if (env.COOKIE_SECURE) {
    return env.COOKIE_SECURE === "true";
  }
  return env.NODE_ENV === "production";
}

export function sessionMiddleware(): RequestHandler {
  const env = getEnv();
  let store: Store | undefined;

  if (isDatabaseConnected()) {
    const storeOptions = {
      client: mongoose.connection.getClient(),
      dbName: env.MONGODB_DB_NAME,
      collectionName: "admin_sessions",
      ttl: env.SESSION_TTL_SECONDS,
      touchAfter: 86_400,
      autoRemove: "native",
    } as unknown as Parameters<typeof MongoStore.create>[0];

    store = MongoStore.create(storeOptions);
  } else if (env.NODE_ENV === "test") {
    logger.warn("MongoDB is unavailable; using in-memory sessions for tests");
  } else {
    throw new Error("MongoDB connection is required before the Express app can start");
  }

  return session({
    name: env.SESSION_COOKIE_NAME,
    secret: getAuthSecret(),
    store,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: isCookieSecure(),
      sameSite: "lax",
      maxAge: env.SESSION_TTL_SECONDS * 1000,
      path: "/",
    },
  });
}
