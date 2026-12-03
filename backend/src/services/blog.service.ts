import { isDeepStrictEqual } from "node:util";
import type { FilterQuery } from "mongoose";
import { BlogModel, type BlogRecord } from "../models";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";
import { escapeRegExp, slugify } from "../utils/text";
import { isDuplicateKeyError } from "../utils/mongo-errors";
import { serializeRecord } from "../utils/serialize";
import { paginationSkip, type PaginationInput } from "../validators/pagination";
import { parseWithAppError } from "../validators/parse";
import {
  blogFinalSchema,
  type BlogQueryInput,
  type CreateBlogInput,
  type PublicBlogQueryInput,
  type UpdateBlogInput,
} from "../validators/blog.validator";

type JsonRecord = Record<string, unknown>;

const SORT_FIELDS = new Set([
  "createdAt",
  "updatedAt",
  "publishedAt",
  "scheduledFor",
  "title",
  "status",
]);

const CLEARABLE_FIELDS = new Set([
  "coverImage",
  "seoTitle",
  "metaDescription",
  "canonicalUrl",
  "ogTitle",
  "ogDescription",
  "scheduledFor",
]);

const FINAL_BLOG_FIELDS = [
  "title",
  "slug",
  "summary",
  "content",
  "coverImage",
  "author",
  "category",
  "tags",
  "focusKeyword",
  "secondaryKeywords",
  "seoTitle",
  "metaDescription",
  "canonicalUrl",
  "ogTitle",
  "ogDescription",
  "status",
  "frequency",
  "scheduledFor",
  "publishedAt",
  "readingMinutes",
  "internalLinks",
  "inboundLinks",
  "externalLinks",
] as const;

const PUBLIC_PROJECTION = [
  "title",
  "slug",
  "summary",
  "content",
  "coverImage",
  "author",
  "category",
  "tags",
  "focusKeyword",
  "seoTitle",
  "metaDescription",
  "canonicalUrl",
  "ogTitle",
  "ogDescription",
  "status",
  "scheduledFor",
  "publishedAt",
  "readingMinutes",
  "internalLinks",
  "externalLinks",
  "createdAt",
  "updatedAt",
].join(" ");

export function estimateReadingMinutes(content: string): number {
  const words = content
    .replace(/[#>*_`~-]/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.min(120, Math.ceil(words / 200)));
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function dateString(value: unknown): string | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value.toISOString();
  if (typeof value === "string" && value) return value;
  return undefined;
}

function publicVisibilityFilter(now = new Date()): FilterQuery<BlogRecord> {
  return {
    $or: [
      { status: "PUBLISHED", publishedAt: { $not: { $gt: now } } },
      { status: "SCHEDULED", scheduledFor: { $lte: now } },
    ],
  };
}

function blogNotFound(): AppError {
  return new AppError("Blog post not found", HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND);
}

function toPublicBlog(value: unknown): JsonRecord {
  const record = serializeRecord(value);
  const cover = record.coverImage;
  const coverImage =
    cover && typeof cover === "object"
      ? {
          url: text((cover as JsonRecord).url),
          alt: text((cover as JsonRecord).alt),
        }
      : undefined;

  return {
    id: text(record.id),
    title: text(record.title),
    slug: text(record.slug),
    summary: text(record.summary),
    content: text(record.content),
    coverImage: coverImage?.url ? coverImage : undefined,
    author: text(record.author, "SMA REALESTATE AND BUILDERS"),
    category: text(record.category),
    tags: Array.isArray(record.tags)
      ? record.tags.filter((tag): tag is string => typeof tag === "string")
      : [],
    seoTitle: text(record.seoTitle) || undefined,
    metaDescription: text(record.metaDescription) || undefined,
    canonicalUrl: text(record.canonicalUrl) || undefined,
    ogTitle: text(record.ogTitle) || undefined,
    ogDescription: text(record.ogDescription) || undefined,
    publishedAt:
      dateString(record.publishedAt) ??
      dateString(record.scheduledFor) ??
      dateString(record.createdAt),
    updatedAt: dateString(record.updatedAt) ?? dateString(record.createdAt),
    readingMinutes:
      typeof record.readingMinutes === "number"
        ? record.readingMinutes
        : estimateReadingMinutes(text(record.content)),
    internalLinks: Array.isArray(record.internalLinks) ? record.internalLinks : [],
    externalLinks: Array.isArray(record.externalLinks) ? record.externalLinks : [],
  };
}

function buildAdminFilter(input: BlogQueryInput): FilterQuery<BlogRecord> {
  const filter: FilterQuery<BlogRecord> = {};
  if (input.q) {
    const pattern = { $regex: escapeRegExp(input.q), $options: "i" };
    filter.$or = [
      { title: pattern },
      { slug: pattern },
      { summary: pattern },
      { category: pattern },
      { focusKeyword: pattern },
    ];
  }
  if (input.status) filter.status = input.status;
  if (input.frequency) filter.frequency = input.frequency;
  if (input.category) {
    filter.category = { $regex: escapeRegExp(input.category), $options: "i" };
  }
  return filter;
}

function buildAdminSort(input: PaginationInput): Record<string, 1 | -1> {
  const field = input.sortBy && SORT_FIELDS.has(input.sortBy) ? input.sortBy : "createdAt";
  return { [field]: input.sortOrder === "asc" ? 1 : -1 };
}

function buildPublicFilter(input: PublicBlogQueryInput): FilterQuery<BlogRecord> {
  const filter: FilterQuery<BlogRecord> = publicVisibilityFilter();
  if (input.q) {
    const pattern = { $regex: escapeRegExp(input.q), $options: "i" };
    filter.$and = [{ $or: [{ title: pattern }, { summary: pattern }, { focusKeyword: pattern }] }];
  }
  if (input.category) {
    filter.category = { $regex: `^${escapeRegExp(input.category)}$`, $options: "i" };
  }
  if (input.tag) filter.tags = input.tag;
  return filter;
}

function statusFields(
  input: { status?: string; scheduledFor?: Date; publishedAt?: Date },
  existing?: JsonRecord,
): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  if (input.status === "PUBLISHED") {
    fields.publishedAt = input.publishedAt ?? existing?.publishedAt ?? new Date();
  } else if (input.status === "SCHEDULED") {
    fields.scheduledFor = input.scheduledFor ?? existing?.scheduledFor;
    if (!fields.scheduledFor) {
      throw new AppError(
        "scheduledFor is required when scheduling a post",
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        ERROR_CODES.VALIDATION_ERROR,
      );
    }
  }
  return fields;
}

function validateMergedBlog(record: JsonRecord): void {
  const candidate = Object.fromEntries(
    FINAL_BLOG_FIELDS.map((field) => [field, record[field]]),
  );
  parseWithAppError(blogFinalSchema, candidate);
}

export async function listBlogs(input: BlogQueryInput): Promise<{
  items: Record<string, unknown>[];
  total: number;
  page: number;
  limit: number;
}> {
  const filter = buildAdminFilter(input);
  const [records, total] = await Promise.all([
    BlogModel.find(filter)
      .sort(buildAdminSort(input))
      .skip(paginationSkip(input))
      .limit(input.limit)
      .lean()
      .exec(),
    BlogModel.countDocuments(filter).exec(),
  ]);

  return {
    items: records.map((record) => serializeRecord(record)),
    total,
    page: input.page,
    limit: input.limit,
  };
}

export async function getBlogById(id: string): Promise<Record<string, unknown>> {
  const blog = await BlogModel.findById(id).lean().exec();
  if (!blog) throw blogNotFound();
  return serializeRecord(blog);
}

export async function createBlog(
  input: CreateBlogInput,
  actorId: string,
): Promise<Record<string, unknown>> {
  try {
    const blog = await BlogModel.create({
      ...input,
      ...statusFields(input),
      slug: input.slug ?? slugify(input.title),
      readingMinutes: input.readingMinutes ?? estimateReadingMinutes(input.content),
      createdBy: actorId,
      updatedBy: actorId,
    });
    return serializeRecord(blog);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError("Blog slug already exists", HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT);
    }
    throw error;
  }
}

export async function updateBlog(
  id: string,
  input: UpdateBlogInput,
  actorId: string,
): Promise<Record<string, unknown>> {
  try {
    const existing = await BlogModel.findById(id).lean().exec();
    if (!existing) throw blogNotFound();
    const existingRecord = existing as unknown as JsonRecord;

    const normalizedInput: JsonRecord = { ...input };
    const unset: Record<string, 1> = {};
    for (const [field, value] of Object.entries(normalizedInput)) {
      if (value !== null) continue;
      if (!CLEARABLE_FIELDS.has(field)) {
        throw new AppError(
          `${field} cannot be cleared`,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          ERROR_CODES.VALIDATION_ERROR,
        );
      }
      delete normalizedInput[field];
      unset[field] = 1;
    }

    const mergedStatus = text(normalizedInput.status, text(existingRecord.status, "DRAFT"));
    if (mergedStatus === "SCHEDULED" && unset.scheduledFor) {
      throw new AppError(
        "scheduledFor is required when scheduling a post",
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        ERROR_CODES.VALIDATION_ERROR,
      );
    }

    const fields = statusFields(
      {
        status: mergedStatus,
        scheduledFor: normalizedInput.scheduledFor as Date | undefined,
        publishedAt: normalizedInput.publishedAt as Date | undefined,
      },
      existingRecord,
    );

    const next: Record<string, unknown> = { ...normalizedInput, ...fields };
    if (mergedStatus === "PUBLISHED") unset.scheduledFor = 1;
    for (const field of Object.keys(unset)) delete next[field];

    if (normalizedInput.content !== undefined && normalizedInput.readingMinutes === undefined) {
      next.readingMinutes = estimateReadingMinutes(String(normalizedInput.content));
    }
    if (normalizedInput.slug) next.slug = slugify(String(normalizedInput.slug));

    const merged: JsonRecord = { ...existingRecord, ...next };
    for (const field of Object.keys(unset)) delete merged[field];
    validateMergedBlog(merged);

    const changes = Object.fromEntries(
      Object.entries(next).filter(([field, value]) => !isDeepStrictEqual(existingRecord[field], value)),
    );
    const hasUnset = Object.keys(unset).some((field) => existingRecord[field] !== undefined);

    if (Object.keys(changes).length === 0 && !hasUnset) return serializeRecord(existing);

    const update: Record<string, unknown> = {
      $set: { ...changes, updatedBy: actorId },
    };
    if (hasUnset) update.$unset = unset;

    const blog = await BlogModel.findOneAndUpdate({ _id: id }, update, {
      new: true,
      runValidators: true,
    })
      .lean()
      .exec();

    if (!blog) throw blogNotFound();
    return serializeRecord(blog);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError("Blog slug already exists", HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT);
    }
    throw error;
  }
}

async function setStatus(
  id: string,
  status: string,
  actorId: string,
  extra: Record<string, unknown> = {},
  unset: Record<string, 1> = {},
): Promise<Record<string, unknown>> {
  const existing = await BlogModel.findById(id).lean().exec();
  if (!existing) throw blogNotFound();

  const update: Record<string, unknown> = {
    $set: { status, updatedBy: actorId, ...extra },
  };
  if (Object.keys(unset).length) update.$unset = unset;

  const blog = await BlogModel.findOneAndUpdate({ _id: id }, update, {
    new: true,
    runValidators: true,
  })
    .lean()
    .exec();

  if (!blog) throw blogNotFound();
  return serializeRecord(blog);
}

export async function publishBlog(
  id: string,
  actorId: string,
): Promise<Record<string, unknown>> {
  const existing = await BlogModel.findById(id).lean().exec();
  if (!existing) throw blogNotFound();
  const existingRecord = existing as unknown as JsonRecord;
  const publishedAt = existingRecord.publishedAt ?? new Date();
  return setStatus(id, "PUBLISHED", actorId, { publishedAt }, { scheduledFor: 1 });
}

export async function unpublishBlog(
  id: string,
  actorId: string,
): Promise<Record<string, unknown>> {
  return setStatus(id, "DRAFT", actorId, {}, { publishedAt: 1 });
}

export async function archiveBlog(
  id: string,
  actorId: string,
): Promise<Record<string, unknown>> {
  return setStatus(id, "ARCHIVED", actorId);
}

export async function deleteBlog(
  id: string,
  actorId: string,
): Promise<{ id: string; slug: string }> {
  const existing = await BlogModel.findById(id).exec();
  if (!existing) throw blogNotFound();
  const record = serializeRecord(existing);
  await BlogModel.findByIdAndDelete(id).exec();
  void actorId;
  return { id: text(record.id), slug: text(record.slug) };
}

export async function listPublishedBlogs(input: PublicBlogQueryInput): Promise<{
  items: Record<string, unknown>[];
  total: number;
  page: number;
  limit: number;
}> {
  const filter = buildPublicFilter(input);
  const [records, total] = await Promise.all([
    BlogModel.find(filter)
      .select(PUBLIC_PROJECTION)
      .sort({ publishedAt: -1, scheduledFor: -1, createdAt: -1 })
      .skip((input.page - 1) * input.limit)
      .limit(input.limit)
      .lean()
      .exec(),
    BlogModel.countDocuments(filter).exec(),
  ]);

  return {
    items: records.map((record) => toPublicBlog(record)),
    total,
    page: input.page,
    limit: input.limit,
  };
}

export async function getPublishedBlogBySlug(slug: string): Promise<Record<string, unknown>> {
  const blog = await BlogModel.findOne({ slug, ...publicVisibilityFilter() })
    .select(PUBLIC_PROJECTION)
    .lean()
    .exec();

  if (!blog) throw blogNotFound();
  return toPublicBlog(blog);
}

export async function listPublishedBlogCategories(): Promise<string[]> {
  const categories = await BlogModel.distinct("category", publicVisibilityFilter()).exec();
  return categories
    .filter((category): category is string => typeof category === "string" && category.length > 0)
    .sort((left, right) => left.localeCompare(right));
}

export async function listPublishedBlogSlugs(): Promise<
  { slug: string; updatedAt?: string }[]
> {
  const records = await BlogModel.find(publicVisibilityFilter())
    .select("slug updatedAt")
    .sort({ publishedAt: -1, scheduledFor: -1, createdAt: -1 })
    .lean()
    .exec();

  return records.map((record) => {
    const value = record as unknown as JsonRecord;
    return {
      slug: text(value.slug),
      updatedAt: dateString(value.updatedAt),
    };
  });
}
