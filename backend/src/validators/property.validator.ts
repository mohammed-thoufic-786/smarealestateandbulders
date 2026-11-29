import { z } from "zod";
import {
  AREA_UNITS,
  FACING_DIRECTIONS,
  LISTING_TYPES,
  PRICE_UNITS,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  PUBLICATION_STATUSES,
} from "../constants/domain";
import { paginationSchema } from "./pagination";

const propertyImageSchema = z
  .object({
    url: z.string().trim().url(),
    publicId: z.string().trim().min(1).optional(),
    alt: z.string().trim().max(200).optional(),
    width: z.number().int().min(1).optional(),
    height: z.number().int().min(1).optional(),
    order: z.number().int().min(0).optional(),
    isFeatured: z.boolean().optional(),
  })
  .strict();

const propertyDocumentSchema = z
  .object({
    label: z.string().trim().min(1).max(160),
    url: z.string().trim().min(1).optional(),
    verified: z.boolean().default(false),
  })
  .strict();

export const createPropertySchema = z
  .object({
    title: z.string().trim().min(3).max(180),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(3)
      .max(220)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be a URL-safe slug")
      .optional(),
    description: z.string().trim().min(10),
    propertyType: z.enum(PROPERTY_TYPES),
    listingType: z.enum(LISTING_TYPES),
    price: z.number().nonnegative(),
    priceUnit: z.enum(PRICE_UNITS).default("TOTAL"),
    location: z.string().trim().min(2).max(120),
    shortLocation: z.string().trim().max(160).optional(),
    district: z.string().trim().max(120).optional(),
    city: z.string().trim().min(2).max(120),
    state: z.string().trim().min(2).max(120).default("Tamil Nadu"),
    address: z.string().trim().min(5).max(300),
    pincode: z.string().trim().max(20).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    landArea: z.number().nonnegative().optional(),
    areaUnit: z.enum(AREA_UNITS).default("SQFT"),
    bedrooms: z.number().int().min(0).max(20).optional(),
    bathrooms: z.number().int().min(0).max(20).optional(),
    facing: z.enum(FACING_DIRECTIONS).optional(),
    amenities: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
    images: z.array(propertyImageSchema).max(40).default([]),
    documents: z.array(propertyDocumentSchema).max(20).default([]),
    approvalNotes: z.string().trim().max(1000).optional(),
    dtcpNumber: z.string().trim().max(80).optional(),
    featuredImage: z.string().trim().url().optional(),
    propertyStatus: z.enum(PROPERTY_STATUSES).default("AVAILABLE"),
    publicationStatus: z.enum(PUBLICATION_STATUSES).default("DRAFT"),
    featured: z.boolean().default(false),
    seoTitle: z.string().trim().max(60).optional(),
    seoDescription: z.string().trim().max(160).optional(),
  })
  .strict();

export const updatePropertySchema = createPropertySchema.partial().strict();

export const propertyQuerySchema = paginationSchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    city: z.string().trim().min(2).max(120).optional(),
    propertyType: z.enum(PROPERTY_TYPES).optional(),
    listingType: z.enum(LISTING_TYPES).optional(),
    publicationStatus: z.enum(PUBLICATION_STATUSES).optional(),
    propertyStatus: z.enum(PROPERTY_STATUSES).optional(),
    featured: z.enum(["true", "false"]).optional(),
  })
  .strict();

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;
export type PropertyQueryInput = z.infer<typeof propertyQuerySchema>;
