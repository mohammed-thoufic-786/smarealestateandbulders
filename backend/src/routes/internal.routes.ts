import { Router } from "express";
import { requireSchedulerSecret } from "../middleware/scheduler-auth";
import { publishDueScheduledBlogs } from "../services/scheduled-publishing.service";
import { sendSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/async-handler";

export const internalRouter = Router();

internalRouter.post(
  "/blog/publish-scheduled",
  requireSchedulerSecret,
  asyncHandler(async (request, response) => {
    const result = await publishDueScheduledBlogs();
    response.setHeader("Cache-Control", "no-store");
    sendSuccess(response, result, request.id);
  }),
);
