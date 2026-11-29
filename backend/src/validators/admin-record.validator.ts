import { z } from "zod";
import {
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  LEAD_STATUSES,
} from "../constants/domain";
import { paginationSchema } from "./pagination";

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, "must be a valid object id");

export const leadQuerySchema = paginationSchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    status: z.enum(LEAD_STATUSES).optional(),
    priority: z.enum(LEAD_PRIORITIES).optional(),
    source: z.enum(LEAD_SOURCES).optional(),
    assignedTo: objectId.optional(),
    interestedProperty: objectId.optional(),
  })
  .strict();

export const updateLeadSchema = z
  .object({
    status: z.enum(LEAD_STATUSES).optional(),
    priority: z.enum(LEAD_PRIORITIES).optional(),
    assignedTo: objectId.nullable().optional(),
    nextFollowUp: z.coerce.date().nullable().optional(),
    note: z.string().trim().min(1).max(2000).optional(),
  })
  .strict();

export const enquiryQuerySchema = paginationSchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    enquiryStatus: z.enum(ENQUIRY_STATUSES).optional(),
    enquirySource: z.enum(ENQUIRY_SOURCES).optional(),
    assignedTo: objectId.optional(),
    propertyId: objectId.optional(),
  })
  .strict();

export const updateEnquirySchema = z
  .object({
    enquiryStatus: z.enum(ENQUIRY_STATUSES).optional(),
    assignedTo: objectId.nullable().optional(),
    followUpDate: z.coerce.date().nullable().optional(),
    internalNotes: z.string().trim().max(2000).optional(),
    note: z.string().trim().min(1).max(2000).optional(),
  })
  .strict();

export type LeadQueryInput = z.infer<typeof leadQuerySchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type EnquiryQueryInput = z.infer<typeof enquiryQuerySchema>;
export type UpdateEnquiryInput = z.infer<typeof updateEnquirySchema>;
