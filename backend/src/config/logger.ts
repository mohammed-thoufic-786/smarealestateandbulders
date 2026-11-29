import pino from "pino";
import { getEnv } from "./env";

const env = getEnv();

export const logger = pino({
  level: env.LOG_LEVEL,
  base: {
    service: "sma-real-estates-api",
    environment: env.NODE_ENV,
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers.set-cookie",
      "password",
      "passwordHash",
      "currentPassword",
      "newPassword",
      "token",
      "accessToken",
      "refreshToken",
      "session",
      "sessionId",
      "csrfToken",
      "*.password",
      "*.passwordHash",
      "*.token",
      "*.secret",
      "err",
      "err.message",
      "err.stack",
      "error.message",
      "error.stack",
      "cause.message",
      "cause.stack",
      "*.err.message",
      "*.err.stack",
      "*.error.message",
      "*.error.stack",
    ],
    censor: "[REDACTED]",
  },
  transport:
    env.NODE_ENV === "development"
      ? {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
          },
        }
      : undefined,
});
