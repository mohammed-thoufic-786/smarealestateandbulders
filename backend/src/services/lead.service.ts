import type { FilterQuery, UpdateQuery } from "mongoose";
import { LeadModel, type LeadRecord } from "../models";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";
import { escapeRegExp } from "../utils/text";
import { serializeRecord } from "../utils/serialize";
import { paginationSkip, type PaginationInput } from "../validators/pagination";
import type { LeadQueryInput, UpdateLeadInput } from "../validators/admin-record.validator";

const SORT_FIELDS = new Set(["createdAt", "updatedAt", "nextFollowUp", "status", "priority"]);

function buildFilter(input: LeadQueryInput): FilterQuery<LeadRecord> {
  const filter: FilterQuery<LeadRecord> = {};

  if (input.q) {
    const pattern = escapeRegExp(input.q);
    filter.$or = [
      { customerName: { $regex: pattern, $options: "i" } },
      { phone: { $regex: pattern, $options: "i" } },
      { email: { $regex: pattern, $options: "i" } },
    ];
  }
  if (input.status) filter.status = input.status;
  if (input.priority) filter.priority = input.priority;
  if (input.source) filter.source = input.source;
  if (input.assignedTo) filter.assignedTo = input.assignedTo;
  if (input.interestedProperty) filter.interestedProperty = input.interestedProperty;

  return filter;
}

function buildSort(input: PaginationInput): Record<string, 1 | -1> {
  const field = input.sortBy && SORT_FIELDS.has(input.sortBy) ? input.sortBy : "createdAt";
  return { [field]: input.sortOrder === "asc" ? 1 : -1 };
}

function leadNotFound(): AppError {
  return new AppError("Lead not found", HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND);
}

export async function listLeads(
  input: LeadQueryInput,
): Promise<{ items: Record<string, unknown>[]; total: number; page: number; limit: number }> {
  const filter = buildFilter(input);
  const [records, total] = await Promise.all([
    LeadModel.find(filter)
      .sort(buildSort(input))
      .skip(paginationSkip(input))
      .limit(input.limit)
      .lean()
      .exec(),
    LeadModel.countDocuments(filter).exec(),
  ]);

  return {
    items: records.map((record) => serializeRecord(record)),
    total,
    page: input.page,
    limit: input.limit,
  };
}

export async function getLeadById(id: string): Promise<Record<string, unknown>> {
  const lead = await LeadModel.findById(id).lean().exec();
  if (!lead) throw leadNotFound();
  return serializeRecord(lead);
}

export async function updateLead(
  id: string,
  input: UpdateLeadInput,
  actorId: string,
): Promise<Record<string, unknown>> {
  const { note, ...fields } = input;
  const update: UpdateQuery<LeadRecord> = {
    $set: { ...fields, updatedBy: actorId },
  };

  if (note) {
    update.$push = {
      notes: { author: actorId, text: note, createdAt: new Date() },
    };
  }

  const lead = await LeadModel.findByIdAndUpdate(id, update, {
    new: true,
    runValidators: true,
  })
    .lean()
    .exec();

  if (!lead) throw leadNotFound();
  return serializeRecord(lead);
}
