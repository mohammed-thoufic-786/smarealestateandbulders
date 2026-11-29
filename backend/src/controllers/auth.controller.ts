import { randomBytes } from "node:crypto";
import type { Request, RequestHandler } from "express";
import { Types } from "mongoose";
import { getEnv } from "../config/env";
import { logger } from "../config/logger";
import { isCookieSecure } from "../config/session";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { authenticateAdmin } from "../services/auth.service";
import { recordAuditEvent } from "../services/audit.service";
import { AppError } from "../utils/app-error";
import { asyncHandler } from "../utils/async-handler";
import { safeErrorMessage } from "../utils/redact";
import { loginSchema } from "../validators/auth.validator";

function regenerateSession(request: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    request.session.regenerate((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

function saveSession(request: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    request.session.save((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

function destroySession(request: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    request.session.destroy((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

function clearAuthCookies(request: Request, response: Parameters<RequestHandler>[1]): void {
  const env = getEnv();
  response.clearCookie(env.SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isCookieSecure(),
    sameSite: "lax",
    path: "/",
  });
  response.clearCookie(env.CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: isCookieSecure(),
    sameSite: "lax",
    path: "/",
  });
  request.cookies = {};
}

export const getCsrfToken: RequestHandler = (request, response) => {
  response.set("Cache-Control", "no-store");
  response.status(HTTP_STATUS.OK).json({
    success: true,
    data: { csrfToken: request.session.csrfToken },
    requestId: request.id,
  });
};

export const login: RequestHandler = asyncHandler(async (request, response) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) {
    throw new AppError("Invalid login payload", HTTP_STATUS.UNPROCESSABLE_ENTITY, ERROR_CODES.VALIDATION_ERROR);
  }

  const admin = await authenticateAdmin(parsed.data.email, parsed.data.password);
  if (!admin) {
    throw new AppError("Invalid email or password", HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.UNAUTHORIZED);
  }

  const csrfToken = request.session.csrfToken ?? randomBytes(32).toString("hex");
  await regenerateSession(request);
  request.session.csrfToken = csrfToken;
  request.session.adminUserId = admin.id;
  await saveSession(request);

  await recordAuditEvent({
    actor: admin.id,
    action: "LOGIN",
    targetType: "USER",
    targetId: admin.id,
    details: { email: admin.email, role: admin.role },
    ipAddress: request.ip,
    userAgent: request.header("user-agent"),
  }).catch((error: unknown) => {
    logger.warn({ errorMessage: safeErrorMessage(error) }, "Audit log write failed after login");
  });

  response.set("Cache-Control", "no-store");
  response.status(HTTP_STATUS.OK).json({
    success: true,
    data: { admin },
    requestId: request.id,
  });
});

export const logout: RequestHandler = asyncHandler(async (request, response) => {
  const actor = request.session.adminUserId;

  if (actor && Types.ObjectId.isValid(actor)) {
    await recordAuditEvent({
      actor,
      action: "LOGOUT",
      targetType: "USER",
      targetId: actor,
      ipAddress: request.ip,
      userAgent: request.header("user-agent"),
    }).catch((error: unknown) => {
      logger.warn({ errorMessage: safeErrorMessage(error) }, "Audit log write failed after logout");
    });
  }

  await destroySession(request);
  clearAuthCookies(request, response);

  response.set("Cache-Control", "no-store");
  response.status(HTTP_STATUS.OK).json({
    success: true,
    data: { loggedOut: true },
    requestId: request.id,
  });
});

export const me: RequestHandler = (request, response) => {
  response.set("Cache-Control", "no-store");
  response.status(HTTP_STATUS.OK).json({
    success: true,
    data: { admin: request.admin },
    requestId: request.id,
  });
};
