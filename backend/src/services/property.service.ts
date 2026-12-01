import { isDeepStrictEqual } from "node:util";
import type { FilterQuery } from "mongoose";
import { PropertyModel, type PropertyRecord } from "../models";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";
import { escapeRegExp, slugify } from "../utils/text";
import { isDuplicateKeyError } from "../utils/mongo-errors";
import { serializeRecord } from "../utils/serialize";
import { paginationSkip, type PaginationInput } from "../validators/pagination";
import type {
  CreatePropertyInput,
  PropertyQueryInput,
  UpdatePropertyInput,
} from "../validators/property.validator";

const SORT_FIELDS = new Set(["createdAt", "updatedAt", "price", "title", "publicationStatus"]);

function buildFilter(input: PropertyQueryInput): FilterQuery<PropertyRecord> {
  const filter: FilterQuery<PropertyRecord> = {};

  if (input.q) {
    filter.$text = { $search: input.q };
  }
  if (input.city) {
    filter.city = { $regex: escapeRegExp(input.city), $options: "i" };
  }
  if (input.propertyType) filter.propertyType = input.propertyType;
  if (input.listingType) filter.listingType = input.listingType;
  if (input.publicationStatus) filter.publicationStatus = input.publicationStatus;
  if (input.propertyStatus) filter.propertyStatus = input.propertyStatus;
  if (input.featured) filter.featured = input.featured === "true";

  return filter;
}

function buildSort(input: PaginationInput): Record<string, 1 | -1> {
  const field = input.sortBy && SORT_FIELDS.has(input.sortBy) ? input.sortBy : "createdAt";
  return { [field]: input.sortOrder === "asc" ? 1 : -1 };
}

function propertyNotFound(): AppError {
  return new AppError("Property not found", HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND);
}

export async function listProperties(
  input: PropertyQueryInput,
): Promise<{ items: Record<string, unknown>[]; total: number; page: number; limit: number }> {
  const filter = buildFilter(input);
  const [records, total] = await Promise.all([
    PropertyModel.find(filter)
      .sort(buildSort(input))
      .skip(paginationSkip(input))
      .limit(input.limit)
      .lean()
      .exec(),
    PropertyModel.countDocuments(filter).exec(),
  ]);

  return {
    items: records.map((record) => serializeRecord(record)),
    total,
    page: input.page,
    limit: input.limit,
  };
}

export async function getPropertyById(id: string): Promise<Record<string, unknown>> {
  const property = await PropertyModel.findById(id).lean().exec();
  if (!property) throw propertyNotFound();
  return serializeRecord(property);
}

export async function createProperty(
  input: CreatePropertyInput,
  actorId: string,
): Promise<Record<string, unknown>> {
  try {
    const property = await PropertyModel.create({
      ...input,
      slug: input.slug ?? slugify(input.title),
      createdBy: actorId,
      updatedBy: actorId,
    });
    return serializeRecord(property);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError("Property slug already exists", HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT);
    }
    throw error;
  }
}

export async function updateProperty(
  id: string,
  input: UpdatePropertyInput,
  actorId: string,
): Promise<Record<string, unknown>> {
  try {
    const existing = await PropertyModel.findById(id).lean().exec();
    if (!existing) throw propertyNotFound();

    const changes = Object.fromEntries(
      Object.entries(input).filter(
        ([field, value]) =>
          !isDeepStrictEqual(existing[field as keyof PropertyRecord], value),
      ),
    ) as Partial<UpdatePropertyInput>;

    if (Object.keys(changes).length === 0) return serializeRecord(existing);

    const property = await PropertyModel.findOneAndUpdate(
      { _id: id },
      { $set: { ...changes, updatedBy: actorId } },
      { new: true, runValidators: true },
    )
      .lean()
      .exec();

    if (!property) throw propertyNotFound();
    return serializeRecord(property);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError("Property slug already exists", HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT);
    }
    throw error;
  }
}

export async function archiveProperty(
  id: string,
  actorId: string,
): Promise<Record<string, unknown>> {
  const existing = await PropertyModel.findById(id).lean().exec();
  if (!existing) throw propertyNotFound();
  if (existing.publicationStatus === "ARCHIVED") return serializeRecord(existing);

  const property = await PropertyModel.findOneAndUpdate(
    { _id: id },
    { $set: { publicationStatus: "ARCHIVED", updatedBy: actorId } },
    { new: true, runValidators: true },
  )
    .lean()
    .exec();

  if (!property) throw propertyNotFound();
  return serializeRecord(property);
}
