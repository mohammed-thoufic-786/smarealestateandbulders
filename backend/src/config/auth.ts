import { randomBytes } from "node:crypto";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { USER_ROLES, type UserRole } from "../constants/domain";
import { AppError } from "../utils/app-error";
import { getEnv } from "./env";

const developmentSessionSecret = randomBytes(32).toString("hex");

export function getAuthSecret(): string {
  const env = getEnv();
  if (env.SESSION_SECRET) return env.SESSION_SECRET;
  if (env.JWT_SECRET) return env.JWT_SECRET;
  if (env.NODE_ENV === "production") {
    throw new AppError(
      "SESSION_SECRET or JWT_SECRET is required in production",
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      ERROR_CODES.INTERNAL_ERROR,
    );
  }
  return developmentSessionSecret;
}

export function isAdminRole(role: string): role is UserRole {
  return USER_ROLES.includes(role as UserRole);
}
