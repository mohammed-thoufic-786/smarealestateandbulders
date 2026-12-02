import { logger } from "../config/logger";
import { BlogModel } from "../models";
import { safeErrorMessage } from "../utils/redact";
import { notifyBlogRevalidationWithRetry } from "./revalidation.service";

type JsonRecord = Record<string, unknown>;

const MAX_POSTS_PER_RUN = 50;

export interface ScheduledPublishingResult {
  scanned: number;
  published: number;
  failed: number;
  revalidationFailures: number;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function validDate(value: unknown): Date | undefined {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return undefined;
}

export async function publishDueScheduledBlogs(
  now = new Date(),
): Promise<ScheduledPublishingResult> {
  const due = await BlogModel.find({
    status: "SCHEDULED",
    scheduledFor: { $lte: now },
  })
    .sort({ scheduledFor: 1, _id: 1 })
    .limit(MAX_POSTS_PER_RUN)
    .lean()
    .exec();

  let published = 0;
  let failed = 0;
  let revalidationFailures = 0;

  for (const raw of due) {
    const record = raw as unknown as JsonRecord;
    const scheduledFor = validDate(record.scheduledFor);
    const publishedAt = validDate(record.publishedAt) ?? scheduledFor ?? now;

    try {
      const updated = await BlogModel.findOneAndUpdate(
        {
          _id: record._id,
          status: "SCHEDULED",
          scheduledFor: { $lte: now },
        },
        {
          $set: { status: "PUBLISHED", publishedAt },
          $unset: { scheduledFor: 1 },
        },
        { new: true, runValidators: true },
      )
        .lean()
        .exec();

      if (!updated) continue;
      published += 1;

      const slug = text((updated as unknown as JsonRecord).slug);
      if (slug && !(await notifyBlogRevalidationWithRetry(slug, 3))) {
        revalidationFailures += 1;
      }
    } catch (error) {
      failed += 1;
      logger.error(
        {
          blogId: text(record._id),
          errorMessage: safeErrorMessage(error),
        },
        "Scheduled blog publication failed",
      );
    }
  }

  if (due.length > 0) {
    logger.info(
      { scanned: due.length, published, failed, revalidationFailures },
      "Scheduled blog publication run completed",
    );
  }

  return { scanned: due.length, published, failed, revalidationFailures };
}
