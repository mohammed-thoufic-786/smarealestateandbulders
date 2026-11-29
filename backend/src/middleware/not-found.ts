import type { RequestHandler } from "express";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";

export const notFoundHandler: RequestHandler = (request, response) => {
  response.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    error: {
      code: ERROR_CODES.NOT_FOUND,
      message: "Resource not found.",
    },
    requestId: request.id,
  });
};
