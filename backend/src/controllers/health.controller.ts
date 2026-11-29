import type { RequestHandler } from "express";
import { getRuntimeDatabaseHealth } from "../config/database";
import { API_VERSION, SERVICE_NAME } from "../constants/http";
import { asyncHandler } from "../utils/async-handler";

const startedAt = Date.now();

function uptimeSeconds(): number {
  return Math.floor((Date.now() - startedAt) / 1000);
}

export const liveness: RequestHandler = (request, response) => {
  response.status(200).json({
    success: true,
    data: {
      status: "ok",
      service: SERVICE_NAME,
      version: API_VERSION,
      uptimeSeconds: uptimeSeconds(),
      timestamp: new Date().toISOString(),
    },
    requestId: request.id,
  });
};

export const readiness: RequestHandler = asyncHandler(async (request, response) => {
  const database = await getRuntimeDatabaseHealth();
  const isReady = database.status !== "unavailable";

  response.status(isReady ? 200 : 503).json({
    success: isReady,
    data: {
      status: isReady ? "ready" : "unavailable",
      service: SERVICE_NAME,
      version: API_VERSION,
      uptimeSeconds: uptimeSeconds(),
      timestamp: new Date().toISOString(),
      checks: {
        configuration: "ok",
        database: database.status,
        databaseState: database.state,
      },
    },
    requestId: request.id,
  });
});
