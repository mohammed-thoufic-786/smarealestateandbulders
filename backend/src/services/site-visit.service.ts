import type { FilterQuery, UpdateQuery } from "mongoose";
import { SiteVisitModel, type SiteVisitRecord } from "../models";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";
import { escapeRegExp } from "../utils/text";
import { serializeRecord } from "../utils/serialize";
import { paginationSkip, type PaginationInput } from "../validators/pagination";
import type { PublicSiteVisitInput } from "../validators/public.validator";
import type {
  SiteVisitQueryInput,
  UpdateSiteVisitInput,
} from "../validators/admin-record.validator";
import { buildSubmissionDedupeKey, isDuplicateKeyError } from "./submission-dedupe";
import { requirePublishedProperty } from "./public-property.service";

const SORT_FIELDS = new Set(["createdAt", "updatedAt", "preferredDate", "status"]);

function buildFilter(input: SiteVisitQueryInput): FilterQuery<SiteVisitRecord> {
  const filter: FilterQuery<SiteVisitRecord> = {};

  if (input.q) {
    const pattern = escapeRegExp(input.q);
    filter.$or = [
      { customerName: { $regex: pattern, $options: "i" } },
      { phone: { $regex: pattern, $options: "i" } },
      { email: { $regex: pattern, $options: "i" } },
    ];
  }
  if (input.status) filter.status = input.status;
  if (input.assignedTo) filter.assignedTo = input.assignedTo;
  if (input.propertyId) filter.propertyId = input.propertyId;
  if (input.propertySlug) filter.propertySlug = input.propertySlug;

  return filter;
}

function buildSort(input: PaginationInput): Record<string, 1 | -1> {
  const field = input.sortBy && SORT_FIELDS.has(input.sortBy) ? input.sortBy : "createdAt";
  return { [field]: input.sortOrder === "asc" ? 1 : -1 };
}

function siteVisitNotFound(): AppError {
  return new AppError("Site visit not found", HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND);
}

function toPublicResult(record: Record<string, unknown>): Record<string, unknown> {
  return {
    id: record.id,
    status: record.status ?? "REQUESTED",
    propertyId: record.propertyId,
    propertyTitle: record.propertyTitle,
    preferredDate: record.preferredDate,
    preferredTime: record.preferredTime,
  };
}

export async function createPublicSiteVisit(
  input: PublicSiteVisitInput,
): Promise<Record<string, unknown>> {
  const property = await requirePublishedProperty({
    propertyId: input.propertyId,
    propertySlug: input.propertySlug,
  });
  const dedupeKey = buildSubmissionDedupeKey("site-visit", 600_000, [
    input.customerName,
    input.phone,
    input.email,
    input.message,
    input.preferredDate,
    input.preferredTime,
    input.contactPreference,
    property.id,
  ]);

  const existing = await SiteVisitModel.findOne({ dedupeKey }).lean().exec();
  if (existing) return toPublicResult(serializeRecord(existing));

  try {
    const visit = await SiteVisitModel.create({
      customerName: input.customerName,
      email: input.email,
      phone: input.phone,
      message: input.message || `Site visit request for ${property.title}.`,
      propertyId: property.id,
      propertyTitle: property.title,
      propertySlug: input.propertySlug,
      preferredDate: new Date(`${input.preferredDate}T00:00:00Z`),
      preferredTime: input.preferredTime,
      contactPreference: input.contactPreference,
      status: "REQUESTED",
      history: [],
      dedupeKey,
    });

    return toPublicResult(serializeRecord(visit));
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const duplicate = await SiteVisitModel.findOne({ dedupeKey }).lean().exec();
    if (!duplicate) throw siteVisitNotFound();
    return toPublicResult(serializeRecord(duplicate));
  }
}

export async function listSiteVisits(
  input: SiteVisitQueryInput,
): Promise<{ items: Record<string, unknown>[]; total: number; page: number; limit: number }> {
  const filter = buildFilter(input);
  const [records, total] = await Promise.all([
    SiteVisitModel.find(filter)
      .sort(buildSort(input))
      .skip(paginationSkip(input))
      .limit(input.limit)
      .lean()
      .exec(),
    SiteVisitModel.countDocuments(filter).exec(),
  ]);

  return {
    items: records.map((record) => serializeRecord(record)),
    total,
    page: input.page,
    limit: input.limit,
  };
}

export async function getSiteVisitById(id: string): Promise<Record<string, unknown>> {
  const visit = await SiteVisitModel.findById(id).select("+internalNotes").lean().exec();
  if (!visit) throw siteVisitNotFound();
  return serializeRecord(visit);
}

export async function updateSiteVisit(
  id: string,
  input: UpdateSiteVisitInput,
  actorId: string,
): Promise<Record<string, unknown>> {
  const existing = await SiteVisitModel.findById(id).select("+internalNotes").lean().exec();
  if (!existing) throw siteVisitNotFound();

  const { note, preferredDate, ...fields } = input;
  const update: UpdateQuery<SiteVisitRecord> = {
    $set: {
      ...fields,
      ...(preferredDate ? { preferredDate: new Date(`${preferredDate}T00:00:00Z`) } : {}),
    },
  };

  if (note || input.status) {
    const status = input.status ?? (existing.status as "REQUESTED");
    update.$push = {
      history: { status, note, actor: actorId, createdAt: new Date() },
    };
  }

  const visit = await SiteVisitModel.findByIdAndUpdate(id, update, {
    new: true,
    runValidators: true,
  })
    .select("+internalNotes")
    .lean()
    .exec();

  if (!visit) throw siteVisitNotFound();
  return serializeRecord(visit);
}
