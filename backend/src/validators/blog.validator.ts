import { z } from "zod";
import {
  BLOG_LINK_STATUSES,
  BLOG_STATUSES,
  PUBLICATION_FREQUENCIES,
} from "../constants/domain";
import { paginationSchema } from "./pagination";

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isSafeRelativePath(value: string): boolean {
  return (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\") &&
    !value.includes("\\")
  );
}

function isCloudinaryHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

const relativeOrHttpUrl = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((value) => isSafeRelativePath(value) || isHttpUrl(value), {
    message: "must be a relative path or an http(s) URL",
  });

const coverImageUrl = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((value) => isSafeRelativePath(value) || isCloudinaryHttpsUrl(value), {
    message: "must be a relative path or a Cloudinary HTTPS URL",
  });

const httpUrl = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((value) => isHttpUrl(value), { message: "must be an http(s) URL" });

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(220)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be a URL-safe slug");

const blogCoverImageSchema = z
  .object({
    url: coverImageUrl,
    publicId: z.string().trim().min(1).max(300).optional(),
    alt: z.string().trim().min(1).max(200),
  })
  .strict();

const blogInternalLinkSchema = z
  .object({
    sourcePage: z.string().trim().max(220).optional(),
    targetUrl: relativeOrHttpUrl,
    anchorText: z.string().trim().min(1).max(200),
    reason: z.string().trim().max(500).optional(),
    status: z.enum(BLOG_LINK_STATUSES).default("SUGGESTED"),
  })
  .strict();

const blogExternalLinkSchema = z
  .object({
    url: httpUrl,
    siteName: z.string().trim().max(160).optional(),
    anchorText: z.string().trim().min(1).max(200),
    purpose: z.string().trim().max(500).optional(),
    trusted: z.boolean().default(false),
    status: z.enum(BLOG_LINK_STATUSES).default("SUGGESTED"),
  })
  .strict();

const blogFields = {
  title: z.string().trim().min(5).max(180),
  slug: slugSchema.optional(),
  summary: z.string().trim().min(10).max(320),
  content: z.string().trim().min(50),
  coverImage: blogCoverImageSchema.optional(),
  author: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  tags: z.array(z.string().trim().min(1).max(60)).max(20),
  focusKeyword: z.string().trim().min(2).max(120),
  secondaryKeywords: z.array(z.string().trim().min(1).max(120)).max(20),
  seoTitle: z.string().trim().max(70).optional(),
  metaDescription: z.string().trim().max(180).optional(),
  canonicalUrl: relativeOrHttpUrl.optional(),
  ogTitle: z.string().trim().max(120).optional(),
  ogDescription: z.string().trim().max(300).optional(),
  status: z.enum(BLOG_STATUSES),
  frequency: z.enum(PUBLICATION_FREQUENCIES),
  scheduledFor: z.coerce.date().optional(),
  publishedAt: z.coerce.date().optional(),
  readingMinutes: z.number().int().min(1).max(120).optional(),
  internalLinks: z.array(blogInternalLinkSchema).max(50),
  inboundLinks: z.array(blogInternalLinkSchema).max(50),
  externalLinks: z.array(blogExternalLinkSchema).max(50),
};

export const blogFinalSchema = z.object(blogFields).strict();

export const createBlogSchema = z
  .object({
    ...blogFields,
    tags: blogFields.tags.default([]),
    secondaryKeywords: blogFields.secondaryKeywords.default([]),
    status: blogFields.status.default("DRAFT"),
    frequency: blogFields.frequency.default("CUSTOM"),
    internalLinks: blogFields.internalLinks.default([]),
    inboundLinks: blogFields.inboundLinks.default([]),
    externalLinks: blogFields.externalLinks.default([]),
  })
  .strict()
  .superRefine((input, context) => {
    if (input.status === "SCHEDULED" && !input.scheduledFor) {
      context.addIssue({
        code: "custom",
        message: "scheduledFor is required when status is SCHEDULED",
        path: ["scheduledFor"],
      });
    }
  });

export const updateBlogSchema = z
  .object({
    ...blogFields,
    coverImage: blogCoverImageSchema.nullable().optional(),
    seoTitle: blogFields.seoTitle.nullable(),
    metaDescription: blogFields.metaDescription.nullable(),
    canonicalUrl: blogFields.canonicalUrl.nullable(),
    ogTitle: blogFields.ogTitle.nullable(),
    ogDescription: blogFields.ogDescription.nullable(),
    scheduledFor: z.coerce.date().nullable(),
  })
  .partial()
  .strict();

export const blogQuerySchema = paginationSchema
  .extend({
    q: z.string().trim().min(1).max(120).optional(),
    status: z.enum(BLOG_STATUSES).optional(),
    frequency: z.enum(PUBLICATION_FREQUENCIES).optional(),
    category: z.string().trim().min(1).max(80).optional(),
  })
  .strict();

export const publicBlogQuerySchema = z
  .object({
    q: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    tag: z.string().trim().min(1).max(60).optional(),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(12),
  })
  .strict();

export type CreateBlogInput = z.infer<typeof createBlogSchema>;
export type UpdateBlogInput = z.infer<typeof updateBlogSchema>;
export type BlogQueryInput = z.infer<typeof blogQuerySchema>;
export type PublicBlogQueryInput = z.infer<typeof publicBlogQuerySchema>;
