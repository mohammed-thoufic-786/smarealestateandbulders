import { randomBytes, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { getEnv } from "../config/env";
import { isCookieSecure } from "../config/session";
import { ERROR_CODES } from "../constants/http";
import { AppError } from "../utils/app-error";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function isHealthPath(path: string): boolean {
  return path === "/healthz" || path === "/readyz" || path.startsWith("/api/v1/health");
}

function tokensMatch(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export const initializeCsrf: RequestHandler = (request, response, next) => {
  if (isHealthPath(request.path) || (SAFE_METHODS.has(request.method) && request.path !== "/api/v1/auth/csrf")) {
    next();
    return;
  }

  const env = getEnv();
  request.session.csrfToken ??= randomBytes(32).toString("hex");

  if (request.cookies?.[env.CSRF_COOKIE_NAME] !== request.session.csrfToken) {
    response.cookie(env.CSRF_COOKIE_NAME, request.session.csrfToken, {
      httpOnly: false,
      secure: isCookieSecure(),
      sameSite: "lax",
      maxAge: env.SESSION_TTL_SECONDS * 1000,
      path: "/",
    });
  }

  next();
};

export const requireCsrf: RequestHandler = (request, _response, next) => {
  if (SAFE_METHODS.has(request.method)) {
    next();
    return;
  }

  const env = getEnv();
  const sessionToken = request.session.csrfToken;
  const headerToken = request.header("x-csrf-token");
  const cookieToken = request.cookies?.[env.CSRF_COOKIE_NAME];

  if (
    !sessionToken ||
    !headerToken ||
    !cookieToken ||
    !tokensMatch(headerToken, sessionToken) ||
    !tokensMatch(cookieToken, sessionToken)
  ) {
    next(new AppError("Invalid or missing CSRF token", 403, ERROR_CODES.CSRF_INVALID));
    return;
  }

  next();
};
