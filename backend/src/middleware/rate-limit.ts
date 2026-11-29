import type { Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { getEnv } from "../config/env";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";

const env = getEnv();

function rateLimitHandler(request: Request, response: Response): void {
  response.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
    success: false,
    error: {
      code: ERROR_CODES.RATE_LIMITED,
      message: "Too many requests.",
    },
    requestId: request.id,
  });
}

export const apiRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: (request) =>
    request.path === "/healthz" ||
    request.path === "/readyz" ||
    request.path.startsWith("/api/v1/health"),
  handler: rateLimitHandler,
});

export const authRateLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: rateLimitHandler,
});

export const publicWriteRateLimiter = rateLimit({
  windowMs: env.PUBLIC_RATE_LIMIT_WINDOW_MS,
  limit: env.PUBLIC_RATE_LIMIT_MAX,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: rateLimitHandler,
});
