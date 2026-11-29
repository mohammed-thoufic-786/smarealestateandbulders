import type { RequestHandler } from "express";
import { sendSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/async-handler";
import { getDashboardSummary } from "../services/dashboard.service";

export const getAdminDashboard: RequestHandler = asyncHandler(async (request, response) => {
  const summary = await getDashboardSummary();
  sendSuccess(response, summary, request.id);
});
