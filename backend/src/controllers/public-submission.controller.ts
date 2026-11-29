import type { RequestHandler } from "express";
import { HTTP_STATUS } from "../constants/http";
import { sendSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/async-handler";
import { parseWithAppError } from "../validators/parse";
import { publicEnquirySchema, publicLeadSchema } from "../validators/public.validator";
import {
  createPublicEnquiry,
  createPublicLead,
} from "../services/public-submission.service";

export const createPublicLeadHandler: RequestHandler = asyncHandler(async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  const input = parseWithAppError(publicLeadSchema, request.body);
  const lead = await createPublicLead(input);
  sendSuccess(response, lead, request.id, HTTP_STATUS.CREATED);
});

export const createPublicEnquiryHandler: RequestHandler = asyncHandler(async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  const input = parseWithAppError(publicEnquirySchema, request.body);
  const enquiry = await createPublicEnquiry(input);
  sendSuccess(response, enquiry, request.id, HTTP_STATUS.CREATED);
});
