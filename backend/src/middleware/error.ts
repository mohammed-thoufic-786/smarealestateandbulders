import type { ErrorRequestHandler } from "express";
import { logger } from "../config/logger";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";
import { safeErrorMessage } from "../utils/redact";

function isParseError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    (error as { type?: unknown }).type === "entity.parse.failed"
  );
}

export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  if (error instanceof AppError) {
    const isServerError = error.statusCode >= HTTP_STATUS.INTERNAL_SERVER_ERROR;
    if (isServerError) {
      logger.error(
        { requestId: request.id, errorCode: error.code, errorMessage: safeErrorMessage(error) },
        "Application error",
      );
    }

    response.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: isServerError ? "Internal server error." : error.message,
      },
      requestId: request.id,
    });
    return;
  }

  if (isParseError(error)) {
    response.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      error: {
        code: ERROR_CODES.INVALID_JSON,
        message: "Invalid JSON body.",
      },
      requestId: request.id,
    });
    return;
  }

  logger.error(
    {
      requestId: request.id,
      errorName: error instanceof Error ? error.name : "UnknownError",
      errorMessage: safeErrorMessage(error),
    },
    "Unhandled request error",
  );
  response.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    success: false,
    error: {
      code: ERROR_CODES.INTERNAL_ERROR,
      message: "Internal server error.",
    },
    requestId: request.id,
  });
};
