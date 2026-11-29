import type { Request } from "express";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "./app-error";

export function requireAdmin(request: Request): { id: string; role: string } {
  if (!request.admin) {
    throw new AppError("Authentication required", HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.UNAUTHORIZED);
  }
  return request.admin;
}
