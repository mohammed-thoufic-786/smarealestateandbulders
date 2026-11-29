import type { RequestHandler } from "express";
import { Types } from "mongoose";
import { isAdminRole } from "../config/auth";
import { getEnv } from "../config/env";
import { isCookieSecure } from "../config/session";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { type UserRole } from "../constants/domain";
import { UserModel } from "../models";
import { AppError } from "../utils/app-error";
import { asyncHandler } from "../utils/async-handler";
import { toAuthenticatedAdmin } from "../services/auth.service";

function clearSessionCookies(request: Parameters<RequestHandler>[0], response: Parameters<RequestHandler>[1]): void {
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
  request.session.destroy(() => undefined);
}

export const requireAuth: RequestHandler = asyncHandler(async (request, response, next) => {
  const adminUserId = request.session.adminUserId;

  if (!adminUserId || !Types.ObjectId.isValid(adminUserId)) {
    throw new AppError("Authentication required", HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.UNAUTHORIZED);
  }

  const admin = await UserModel.findById(adminUserId).select("name email role isActive").exec();

  if (!admin || !admin.isActive || !isAdminRole(admin.role)) {
    clearSessionCookies(request, response);
    throw new AppError("Authentication required", HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.UNAUTHORIZED);
  }

  request.admin = toAuthenticatedAdmin(admin);
  next();
});

export function requireRole(...roles: UserRole[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.admin) {
      next(new AppError("Authentication required", HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.UNAUTHORIZED));
      return;
    }

    if (!roles.includes(request.admin.role)) {
      next(new AppError("Insufficient permissions", HTTP_STATUS.FORBIDDEN, ERROR_CODES.FORBIDDEN));
      return;
    }

    next();
  };
}
