import "./config/env";
import { randomUUID } from "node:crypto";
import type { IncomingMessage } from "node:http";
import cookieParser from "cookie-parser";
import express, { type Application } from "express";
import pinoHttp from "pino-http";
import { getEnv } from "./config/env";
import { logger } from "./config/logger";
import { sessionMiddleware } from "./config/session";
import { API_PREFIX } from "./constants/http";
import { initializeCsrf, requireCsrf } from "./middleware/csrf";
import { errorHandler } from "./middleware/error";
import { notFoundHandler } from "./middleware/not-found";
import { apiRateLimiter } from "./middleware/rate-limit";
import { requestId } from "./middleware/request-id";
import { securityHeaders } from "./middleware/security";
import { routes } from "./routes";
import { internalRouter } from "./routes/internal.routes";

function nodeRequestId(request: IncomingMessage): string {
  return (request as IncomingMessage & { id?: string }).id ?? randomUUID();
}

export function createApp(): Application {
  const env = getEnv();
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY === "true" ? 1 : false);

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: nodeRequestId,
      customProps: (request) => ({ requestId: nodeRequestId(request) }),
      autoLogging: {
        ignore: (request) =>
          request.url === "/healthz" || request.url === "/readyz",
      },
    }),
  );

  const [helmetMiddleware, corsMiddleware] = securityHeaders();
  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(express.json({ limit: "1mb", strict: true }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));
  app.use(cookieParser());
  app.use(sessionMiddleware());
  app.use(initializeCsrf);
  app.use(apiRateLimiter);
  app.use(`${API_PREFIX}/internal`, internalRouter);
  app.use(requireCsrf);
  app.use(routes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
