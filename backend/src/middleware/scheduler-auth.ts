import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { getEnv } from "../config/env";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";

function tokensMatch(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export const requireSchedulerSecret: RequestHandler = (request, _response, next) => {
  const secret = getEnv().SCHEDULER_SECRET;
  if (!secret) {
    next(
      new AppError(
        "Scheduler endpoint is not configured",
        HTTP_STATUS.SERVICE_UNAVAILABLE,
        ERROR_CODES.SERVICE_UNAVAILABLE,
      ),
    );
    return;
  }

  const supplied = request.header("x-scheduler-secret");
  if (!supplied || !tokensMatch(supplied, secret)) {
    next(
      new AppError(
        "Invalid scheduler credentials",
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_CODES.UNAUTHORIZED,
      ),
    );
    return;
  }

  next();
};
