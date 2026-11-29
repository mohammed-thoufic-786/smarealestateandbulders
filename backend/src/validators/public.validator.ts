import { z } from "zod";
import { ENQUIRY_SOURCES, LEAD_SOURCES } from "../constants/domain";

const publicLeadSources = LEAD_SOURCES.filter((source) =>
  ["CONTACT_FORM", "SITE_VISIT", "WEBSITE", "WHATSAPP"].includes(source),
) as [string, ...string[]];

const publicEnquirySources = ENQUIRY_SOURCES.filter((source) =>
  ["CONTACT_FORM", "SITE_VISIT", "WEBSITE", "WHATSAPP"].includes(source),
) as [string, ...string[]];

const phoneSchema = z
  .string()
  .trim()
  .min(7)
  .max(20)
  .regex(/^[+\d\s()-]+$/, "must contain only phone characters")
  .refine((value) => /^(?:91)?[6-9]\d{9}$/.test(value.replace(/\D/g, "")), {
    message: "must be a valid Indian mobile number",
  });

const emailSchema = z.string().trim().email().max(160);

const propertySlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be a URL-safe slug")
  .max(220);

const propertyIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, "must be a valid property id");

export const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "must use YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  }, "must be a valid calendar date");

export const timeOnlySchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "must use HH:mm");

const futureDateOnlySchema = dateOnlySchema.refine(
  (value) => value >= new Date().toISOString().slice(0, 10),
  "must be today or a future date",
);

const stringList = z
  .union([z.string(), z.array(z.string())])
  .transform((value) => (Array.isArray(value) ? value : value.split(",")))
  .pipe(z.array(z.string().trim().min(1)).max(40));

export const publicPropertyQuerySchema = z
  .object({
    q: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    categories: stringList.optional(),
    listingType: z.string().trim().min(1).max(40).optional(),
    city: z.string().trim().min(1).max(120).optional(),
    district: z.string().trim().min(1).max(120).optional(),
    area: z.string().trim().min(1).max(120).optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    minArea: z.coerce.number().nonnegative().optional(),
    maxArea: z.coerce.number().nonnegative().optional(),
    bedrooms: z.coerce.number().int().min(0).max(20).optional(),
    bathrooms: z.coerce.number().int().min(0).max(20).optional(),
    facing: z.string().trim().min(1).max(40).optional(),
    amenities: stringList.optional(),
    featured: z.enum(["true", "false"]).optional(),
    verified: z.enum(["true", "false"]).optional(),
    sort: z.enum(["recent", "price_asc", "price_desc", "relevant"]).default("recent"),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(9),
  })
  .strict();

export const publicLeadSchema = z
  .object({
    customerName: z.string().trim().min(2).max(120),
    phone: phoneSchema,
    email: emailSchema.optional(),
    message: z.string().trim().max(2000).optional(),
    source: z.enum(publicLeadSources as [string, ...string[]]),
    propertySlug: propertySlugSchema.optional(),
  })
  .strict();

export const publicEnquirySchema = z
  .object({
    customerName: z.string().trim().min(2).max(120),
    phone: phoneSchema,
    email: emailSchema.optional(),
    message: z.string().trim().max(4000).optional(),
    enquirySource: z.enum(publicEnquirySources as [string, ...string[]]),
    propertyId: propertyIdSchema.optional(),
    propertySlug: propertySlugSchema.optional(),
    preferredDate: dateOnlySchema.optional(),
    preferredTime: timeOnlySchema.optional(),
    contactPreference: z.enum(["call", "whatsapp", "email"]).optional(),
  })
  .strict()
  .refine((input) => Boolean(input.propertyId || input.propertySlug), {
    message: "propertyId or propertySlug is required",
    path: ["propertyId"],
  });

export const publicSiteVisitSchema = z
  .object({
    customerName: z.string().trim().min(2).max(120),
    phone: phoneSchema,
    email: emailSchema,
    message: z.string().trim().max(4000).optional(),
    propertyId: propertyIdSchema.optional(),
    propertySlug: propertySlugSchema.optional(),
    preferredDate: futureDateOnlySchema,
    preferredTime: timeOnlySchema,
    contactPreference: z.enum(["call", "whatsapp", "email"]),
  })
  .strict()
  .refine((input) => Boolean(input.propertyId || input.propertySlug), {
    message: "propertyId or propertySlug is required",
    path: ["propertyId"],
  });

export type PublicPropertyQueryInput = z.infer<typeof publicPropertyQuerySchema>;
export type PublicLeadInput = z.infer<typeof publicLeadSchema>;
export type PublicEnquiryInput = z.infer<typeof publicEnquirySchema>;
export type PublicSiteVisitInput = z.infer<typeof publicSiteVisitSchema>;
