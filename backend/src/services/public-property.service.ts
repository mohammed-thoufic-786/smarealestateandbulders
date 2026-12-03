import type { FilterQuery } from "mongoose";
import { PropertyModel, type PropertyRecord } from "../models";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";
import { escapeRegExp } from "../utils/text";
import { serializeRecord } from "../utils/serialize";
import type { PublicPropertyQueryInput } from "../validators/public.validator";

type JsonRecord = Record<string, unknown>;

const PUBLIC_PROPERTY_PROJECTION = [
  "title",
  "slug",
  "description",
  "propertyType",
  "listingType",
  "price",
  "priceUnit",
  "location",
  "shortLocation",
  "district",
  "city",
  "state",
  "address",
  "pincode",
  "latitude",
  "longitude",
  "landArea",
  "areaUnit",
  "bedrooms",
  "bathrooms",
  "facing",
  "amenities",
  "images",
  "documents",
  "approvalNotes",
  "dtcpNumber",
  "verified",
  "featured",
  "propertyStatus",
  "publicationStatus",
  "seoTitle",
  "seoDescription",
  "createdAt",
  "updatedAt",
].join(" ");

const FRONTEND_CATEGORY_TO_BACKEND: Record<string, string> = {
  residential_plot: "PLOT",
  agricultural_land: "LAND",
  villa: "VILLA",
  apartment: "APARTMENT",
  independent_house: "HOUSE",
  commercial: "COMMERCIAL",
  office_space: "COMMERCIAL",
  shop: "COMMERCIAL",
  industrial: "COMMERCIAL",
  rental: "PLOT",
  investment: "PLOT",
};

const BACKEND_CATEGORY_TO_FRONTEND: Record<string, string> = {
  PLOT: "residential_plot",
  LAND: "agricultural_land",
  VILLA: "villa",
  APARTMENT: "apartment",
  HOUSE: "independent_house",
  COMMERCIAL: "commercial",
};

const FRONTEND_LISTING_TO_BACKEND: Record<string, string> = {
  buy: "SALE",
  rent: "RENT",
  commercial: "SALE",
  lease: "LEASE",
};

const BACKEND_LISTING_TO_FRONTEND: Record<string, string> = {
  SALE: "buy",
  RENT: "rent",
  LEASE: "lease",
};

const BACKEND_STATUS_TO_FRONTEND: Record<string, string> = {
  AVAILABLE: "available",
  SOLD: "sold",
  RENTED: "rented",
  RESERVED: "reserved",
  UNDER_OFFER: "reserved",
  UNAVAILABLE: "draft",
};

const AREA_TO_SQFT: Record<string, number> = {
  SQFT: 1,
  SQ_METERS: 10.7639,
  ACRES: 43560,
  CENTS: 435.6,
};

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function dateString(value: unknown): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  }
  return typeof value === "string" ? value : "";
}

function number(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function toSqft(value: unknown, unit: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  const multiplier = typeof unit === "string" ? (AREA_TO_SQFT[unit] ?? 1) : 1;
  return Math.round(value * multiplier);
}

function buildFilter(input: PublicPropertyQueryInput): FilterQuery<PropertyRecord> {
  const filter: FilterQuery<PropertyRecord> = {
    publicationStatus: "PUBLISHED",
    propertyStatus: { $in: ["AVAILABLE", "UNDER_OFFER"] },
  };

  if (input.q) filter.$text = { $search: input.q };

  const categories = [
    ...(input.category ? [FRONTEND_CATEGORY_TO_BACKEND[input.category] ?? input.category] : []),
    ...(input.categories?.map((item) => FRONTEND_CATEGORY_TO_BACKEND[item] ?? item) ?? []),
  ];
  if (categories.length) filter.propertyType = { $in: [...new Set(categories)] };

  if (input.listingType) {
    filter.listingType = FRONTEND_LISTING_TO_BACKEND[input.listingType] ?? input.listingType;
  }
  if (input.city) filter.city = { $regex: escapeRegExp(input.city), $options: "i" };
  if (input.district) filter.district = { $regex: escapeRegExp(input.district), $options: "i" };
  if (input.area) filter.location = { $regex: escapeRegExp(input.area), $options: "i" };
  if (input.minPrice != null || input.maxPrice != null) {
    filter.price = {
      ...(input.minPrice != null ? { $gte: input.minPrice } : {}),
      ...(input.maxPrice != null ? { $lte: input.maxPrice } : {}),
    };
  }
  if (input.minArea != null || input.maxArea != null) {
    filter.landArea = {
      ...(input.minArea != null ? { $gte: input.minArea } : {}),
      ...(input.maxArea != null ? { $lte: input.maxArea } : {}),
    };
  }
  if (input.bedrooms != null) filter.bedrooms = { $gte: input.bedrooms };
  if (input.bathrooms != null) filter.bathrooms = { $gte: input.bathrooms };
  if (input.facing) filter.facing = input.facing.toUpperCase();
  if (input.amenities?.length) filter.amenities = { $all: input.amenities };
  if (input.featured !== undefined) filter.featured = input.featured === "true";
  if (input.verified === "true") filter.verified = true;
  if (input.verified === "false") filter.verified = false;

  return filter;
}

function buildSort(input: PublicPropertyQueryInput): Record<string, 1 | -1> {
  switch (input.sort) {
    case "price_asc":
      return { price: 1 };
    case "price_desc":
      return { price: -1 };
    case "relevant":
      return { featured: -1, createdAt: -1 };
    default:
      return { createdAt: -1 };
  }
}

function hasVerifiedApprovalDocument(documents: JsonRecord[]): boolean {
  return documents.some(
    (document) =>
      document.verified === true && /\b(dtcp|approvals?|approved)\b/i.test(text(document.label)),
  );
}

function toPublicProperty(value: JsonRecord) {
  const record = serializeRecord(value);
  const propertyType = text(record.propertyType);
  const listingType = text(record.listingType);
  const priceUnit = text(record.priceUnit, "TOTAL").toLowerCase();
  const facing = text(record.facing).toLowerCase();
  const images = Array.isArray(record.images)
    ? record.images
        .filter((image): image is JsonRecord => Boolean(image) && typeof image === "object")
        .map((image, index) => ({
          url: text(image.url),
          alt: text(image.alt),
          width: typeof image.width === "number" ? image.width : undefined,
          height: typeof image.height === "number" ? image.height : undefined,
          isCover: image.isFeatured === true || index === 0,
        }))
    : [];
  const documents = Array.isArray(record.documents)
    ? record.documents
        .filter((document): document is JsonRecord => Boolean(document) && typeof document === "object")
        .map((document) => ({
          label: text(document.label),
          url: text(document.url) || undefined,
          verified: document.verified === true,
        }))
    : [];
  const createdAt = dateString(record.createdAt);
  const updatedAt = dateString(record.updatedAt) || createdAt;
  const approvalStatus = hasVerifiedApprovalDocument(documents) ? "approved" : "pending";

  return {
    _id: text(record.id),
    title: text(record.title),
    slug: text(record.slug),
    description: text(record.description),
    category: BACKEND_CATEGORY_TO_FRONTEND[propertyType] ?? "residential_plot",
    listingType: BACKEND_LISTING_TO_FRONTEND[listingType] ?? "buy",
    price: number(record.price),
    priceUnit: (["total", "per_sqft", "per_month"].includes(priceUnit)
      ? priceUnit
      : "total") as "total" | "per_sqft" | "per_month",
    location: {
      address: text(record.address),
      shortLocation: text(record.shortLocation) || text(record.location),
      area: text(record.location),
      city: text(record.city),
      district: text(record.district) || text(record.city),
      state: text(record.state, "Tamil Nadu"),
      pincode: text(record.pincode),
      coordinates:
        typeof record.latitude === "number" && typeof record.longitude === "number"
          ? { lat: record.latitude, lng: record.longitude }
          : undefined,
    },
    specifications: {
      plotArea: toSqft(record.landArea, record.areaUnit),
      bedrooms: typeof record.bedrooms === "number" ? record.bedrooms : undefined,
      bathrooms: typeof record.bathrooms === "number" ? record.bathrooms : undefined,
      facing: (["east", "west", "north", "south", "north_east", "north_west", "south_east", "south_west"].includes(facing)
        ? facing
        : undefined) as
        | "east"
        | "west"
        | "north"
        | "south"
        | "north_east"
        | "north_west"
        | "south_east"
        | "south_west"
        | undefined,
    },
    amenities: stringArray(record.amenities),
    nearby: [],
    images,
    documents,
    approvalNotes: text(record.approvalNotes) || undefined,
    dtcpNumber: text(record.dtcpNumber) || undefined,
    owner: { _id: "sma", name: "SMA REALESTATE AND BUILDERS" },
    approvalStatus,
    availabilityStatus: BACKEND_STATUS_TO_FRONTEND[text(record.propertyStatus, "AVAILABLE")] ?? "available",
    verified: record.verified === true,
    featured: record.featured === true,
    isDemo: false,
    views: 0,
    publishedAt: updatedAt,
    createdAt,
    updatedAt,
    seoTitle: text(record.seoTitle) || undefined,
    seoDescription: text(record.seoDescription) || undefined,
  };
}

function propertyNotFound(): AppError {
  return new AppError("Property not found", HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND);
}

export async function listPublishedProperties(input: PublicPropertyQueryInput): Promise<{
  items: Record<string, unknown>[];
  total: number;
  page: number;
  limit: number;
}> {
  const filter = buildFilter(input);
  const [records, total] = await Promise.all([
    PropertyModel.find(filter)
      .select(PUBLIC_PROPERTY_PROJECTION)
      .sort(buildSort(input))
      .skip((input.page - 1) * input.limit)
      .limit(input.limit)
      .lean()
      .exec(),
    PropertyModel.countDocuments(filter).exec(),
  ]);

  return {
    items: records.map((record) => toPublicProperty(record as unknown as JsonRecord)),
    total,
    page: input.page,
    limit: input.limit,
  };
}

export async function getPublishedPropertyBySlug(slug: string): Promise<Record<string, unknown>> {
  const property = await PropertyModel.findOne({
    slug,
    publicationStatus: "PUBLISHED",
    propertyStatus: { $in: ["AVAILABLE", "UNDER_OFFER"] },
  })
    .select(PUBLIC_PROPERTY_PROJECTION)
    .lean()
    .exec();

  if (!property) throw propertyNotFound();
  return toPublicProperty(property as unknown as JsonRecord);
}

export async function resolvePublishedPropertyId(slug?: string): Promise<string | undefined> {
  if (!slug) return undefined;
  const property = await PropertyModel.findOne({ slug, publicationStatus: "PUBLISHED" })
    .select("_id")
    .lean()
    .exec();
  return property ? String((property as JsonRecord)._id ?? (property as JsonRecord).id ?? "") : undefined;
}

export async function requirePublishedProperty(input: {
  propertyId?: string;
  propertySlug?: string;
}): Promise<{ id: string; title: string }> {
  if (!input.propertyId && !input.propertySlug) {
    throw new AppError("Property is required", HTTP_STATUS.UNPROCESSABLE_ENTITY, ERROR_CODES.VALIDATION_ERROR);
  }

  const filter: FilterQuery<PropertyRecord> = { publicationStatus: "PUBLISHED" };
  if (input.propertyId) filter._id = input.propertyId;
  if (input.propertySlug) filter.slug = input.propertySlug;

  const property = await PropertyModel.findOne(filter)
    .select("_id title")
    .lean()
    .exec();

  if (!property) {
    throw new AppError("Property not found", HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND);
  }

  const record = property as JsonRecord;
  return {
    id: String(record._id ?? record.id ?? ""),
    title: String(record.title ?? "Property"),
  };
}
