import type { RequestHandler } from "express";
import { HTTP_STATUS } from "../constants/http";
import { sendSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/async-handler";
import { parseWithAppError } from "../validators/parse";
import {
  publicEnquirySchema,
  publicLeadSchema,
  publicSiteVisitSchema,
} from "../validators/public.validator";
import {
  createPublicEnquiry,
  createPublicLead,
} from "../services/public-submission.service";
import { createPublicSiteVisit } from "../services/site-visit.service";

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

export const createPublicSiteVisitHandler: RequestHandler = asyncHandler(async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  const input = parseWithAppError(publicSiteVisitSchema, request.body);
  const visit = await createPublicSiteVisit(input);
  sendSuccess(response, visit, request.id, HTTP_STATUS.CREATED);
});
