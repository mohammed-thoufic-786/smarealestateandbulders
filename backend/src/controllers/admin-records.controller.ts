import type { RequestHandler } from "express";
import { sendPaginated, sendSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/async-handler";
import { requireAdmin } from "../utils/request-admin";
import { recordAdminAudit } from "../services/audit.service";
import {
  getEnquiryById,
  listEnquiries,
  updateEnquiry,
} from "../services/enquiry.service";
import {
  getLeadById,
  listLeads,
  updateLead,
} from "../services/lead.service";
import {
  getSiteVisitById,
  listSiteVisits,
  updateSiteVisit,
} from "../services/site-visit.service";
import { parseWithAppError } from "../validators/parse";
import {
  enquiryQuerySchema,
  leadQuerySchema,
  siteVisitQuerySchema,
  updateEnquirySchema,
  updateLeadSchema,
  updateSiteVisitSchema,
} from "../validators/admin-record.validator";

export const listAdminLeads: RequestHandler = asyncHandler(async (request, response) => {
  const query = parseWithAppError(leadQuerySchema, request.query);
  const result = await listLeads(query);
  sendPaginated(response, result.items, result, request.id);
});

export const getAdminLead: RequestHandler = asyncHandler(async (request, response) => {
  const lead = await getLeadById(request.params.id);
  sendSuccess(response, lead, request.id);
});

export const updateAdminLead: RequestHandler = asyncHandler(async (request, response) => {
  const input = parseWithAppError(updateLeadSchema, request.body);
  const admin = requireAdmin(request);
  const lead = await updateLead(request.params.id, input, admin.id);

  await recordAdminAudit({
    actorId: admin.id,
    action: "UPDATE",
    targetType: "LEAD",
    targetId: String(lead.id),
    details: { changedFields: Object.keys(input) },
    request,
  });

  sendSuccess(response, lead, request.id);
});

export const listAdminEnquiries: RequestHandler = asyncHandler(async (request, response) => {
  const query = parseWithAppError(enquiryQuerySchema, request.query);
  const result = await listEnquiries(query);
  sendPaginated(response, result.items, result, request.id);
});

export const getAdminEnquiry: RequestHandler = asyncHandler(async (request, response) => {
  const enquiry = await getEnquiryById(request.params.id);
  sendSuccess(response, enquiry, request.id);
});

export const updateAdminEnquiry: RequestHandler = asyncHandler(async (request, response) => {
  const input = parseWithAppError(updateEnquirySchema, request.body);
  const admin = requireAdmin(request);
  const enquiry = await updateEnquiry(request.params.id, input, admin.id);

  await recordAdminAudit({
    actorId: admin.id,
    action: "UPDATE",
    targetType: "ENQUIRY",
    targetId: String(enquiry.id),
    details: { changedFields: Object.keys(input) },
    request,
  });

  sendSuccess(response, enquiry, request.id);
});

export const listAdminSiteVisits: RequestHandler = asyncHandler(async (request, response) => {
  const query = parseWithAppError(siteVisitQuerySchema, request.query);
  const result = await listSiteVisits(query);
  sendPaginated(response, result.items, result, request.id);
});

export const getAdminSiteVisit: RequestHandler = asyncHandler(async (request, response) => {
  const visit = await getSiteVisitById(request.params.id);
  sendSuccess(response, visit, request.id);
});

export const updateAdminSiteVisit: RequestHandler = asyncHandler(async (request, response) => {
  const input = parseWithAppError(updateSiteVisitSchema, request.body);
  const admin = requireAdmin(request);
  const visit = await updateSiteVisit(request.params.id, input, admin.id);

  await recordAdminAudit({
    actorId: admin.id,
    action: "UPDATE",
    targetType: "SITE_VISIT",
    targetId: String(visit.id),
    details: { changedFields: Object.keys(input) },
    request,
  });

  sendSuccess(response, visit, request.id);
});
