import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export const requestId: RequestHandler = (request, response, next) => {
  const incoming = request.header("x-request-id");
  request.id = incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
  response.setHeader("X-Request-Id", request.id);
  next();
};
