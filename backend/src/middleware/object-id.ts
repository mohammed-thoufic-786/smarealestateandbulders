import type { RequestHandler } from "express";
import { Types } from "mongoose";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";

export function validateObjectId(paramName = "id"): RequestHandler {
  return (request, _response, next) => {
    const value = request.params[paramName];
    if (!value || !Types.ObjectId.isValid(value)) {
      next(new AppError("Invalid resource id", HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST));
      return;
    }
    next();
  };
}
