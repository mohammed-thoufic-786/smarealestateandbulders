import type { FilterQuery, UpdateQuery } from "mongoose";
import { EnquiryModel, type EnquiryRecord } from "../models";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";
import { escapeRegExp } from "../utils/text";
import { serializeRecord } from "../utils/serialize";
import { paginationSkip, type PaginationInput } from "../validators/pagination";
import type {
  EnquiryQueryInput,
  UpdateEnquiryInput,
} from "../validators/admin-record.validator";

const SORT_FIELDS = new Set(["createdAt", "updatedAt", "followUpDate", "enquiryStatus"]);

function buildFilter(input: EnquiryQueryInput): FilterQuery<EnquiryRecord> {
  const filter: FilterQuery<EnquiryRecord> = {};

  if (input.q) {
    const pattern = escapeRegExp(input.q);
    filter.$or = [
      { customerName: { $regex: pattern, $options: "i" } },
      { phone: { $regex: pattern, $options: "i" } },
      { email: { $regex: pattern, $options: "i" } },
    ];
  }
  if (input.enquiryStatus) filter.enquiryStatus = input.enquiryStatus;
  if (input.enquirySource) filter.enquirySource = input.enquirySource;
  if (input.assignedTo) filter.assignedTo = input.assignedTo;
  if (input.propertyId) filter.propertyId = input.propertyId;

  return filter;
}

function buildSort(input: PaginationInput): Record<string, 1 | -1> {
  const field = input.sortBy && SORT_FIELDS.has(input.sortBy) ? input.sortBy : "createdAt";
  return { [field]: input.sortOrder === "asc" ? 1 : -1 };
}

function enquiryNotFound(): AppError {
  return new AppError("Enquiry not found", HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND);
}

export async function listEnquiries(
  input: EnquiryQueryInput,
): Promise<{ items: Record<string, unknown>[]; total: number; page: number; limit: number }> {
  const filter = buildFilter(input);
  const [records, total] = await Promise.all([
    EnquiryModel.find(filter)
      .sort(buildSort(input))
      .skip(paginationSkip(input))
      .limit(input.limit)
      .lean()
      .exec(),
    EnquiryModel.countDocuments(filter).exec(),
  ]);

  return {
    items: records.map((record) => serializeRecord(record)),
    total,
    page: input.page,
    limit: input.limit,
  };
}

export async function getEnquiryById(id: string): Promise<Record<string, unknown>> {
  const enquiry = await EnquiryModel.findById(id).select("+internalNotes").lean().exec();
  if (!enquiry) throw enquiryNotFound();
  return serializeRecord(enquiry);
}

export async function updateEnquiry(
  id: string,
  input: UpdateEnquiryInput,
  actorId: string,
): Promise<Record<string, unknown>> {
  const existing = await EnquiryModel.findById(id).select("+internalNotes").lean().exec();
  if (!existing) throw enquiryNotFound();

  const { note, ...fields } = input;
  const update: UpdateQuery<EnquiryRecord> = {
    $set: { ...fields },
  };

  if (note || input.enquiryStatus) {
    const status = input.enquiryStatus ?? (existing.enquiryStatus as "NEW");
    update.$push = {
      history: { status, note, actor: actorId, createdAt: new Date() },
    };
  }

  const enquiry = await EnquiryModel.findByIdAndUpdate(id, update, {
    new: true,
    runValidators: true,
  })
    .select("+internalNotes")
    .lean()
    .exec();

  if (!enquiry) throw enquiryNotFound();
  return serializeRecord(enquiry);
}
