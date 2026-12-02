import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import {
  BLOG_LINK_STATUSES,
  BLOG_STATUSES,
  PUBLICATION_FREQUENCIES,
} from "../constants/domain";
import { sanitizeJsonOutput } from "./shared";

const blogCoverImageSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true },
    alt: { type: String, default: "", trim: true, maxlength: 200 },
  },
  { _id: false },
);

const blogInternalLinkSchema = new Schema(
  {
    sourcePage: { type: String, trim: true, maxlength: 220 },
    targetUrl: { type: String, required: true, trim: true, maxlength: 500 },
    anchorText: { type: String, required: true, trim: true, maxlength: 200 },
    reason: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      required: true,
      enum: BLOG_LINK_STATUSES,
      default: "SUGGESTED",
    },
  },
  { _id: false },
);

const blogExternalLinkSchema = new Schema(
  {
    url: { type: String, required: true, trim: true, maxlength: 500 },
    siteName: { type: String, trim: true, maxlength: 160 },
    anchorText: { type: String, required: true, trim: true, maxlength: 200 },
    purpose: { type: String, trim: true, maxlength: 500 },
    trusted: { type: Boolean, default: false },
    status: {
      type: String,
      required: true,
      enum: BLOG_LINK_STATUSES,
      default: "SUGGESTED",
    },
  },
  { _id: false },
);

const blogSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 220,
    },
    summary: { type: String, required: true, trim: true, maxlength: 320 },
    content: { type: String, required: true },
    coverImage: { type: blogCoverImageSchema },
    author: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    tags: { type: [String], default: [] },
    focusKeyword: { type: String, required: true, trim: true, maxlength: 120 },
    secondaryKeywords: { type: [String], default: [] },
    seoTitle: { type: String, trim: true, maxlength: 70 },
    metaDescription: { type: String, trim: true, maxlength: 180 },
    canonicalUrl: { type: String, trim: true, maxlength: 500 },
    ogTitle: { type: String, trim: true, maxlength: 120 },
    ogDescription: { type: String, trim: true, maxlength: 300 },
    status: {
      type: String,
      required: true,
      enum: BLOG_STATUSES,
      default: "DRAFT",
    },
    frequency: {
      type: String,
      required: true,
      enum: PUBLICATION_FREQUENCIES,
      default: "CUSTOM",
    },
    scheduledFor: { type: Date },
    publishedAt: { type: Date },
    readingMinutes: { type: Number, min: 1, max: 120 },
    internalLinks: { type: [blogInternalLinkSchema], default: [] },
    inboundLinks: { type: [blogInternalLinkSchema], default: [] },
    externalLinks: { type: [blogExternalLinkSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeJsonOutput },
  },
);

blogSchema.index(
  { title: "text", summary: "text", content: "text", focusKeyword: "text", tags: "text" },
  {
    weights: { title: 5, focusKeyword: 4, summary: 3, tags: 2, content: 1 },
    name: "blog_text_search",
  },
);
blogSchema.index(
  { status: 1, publishedAt: -1, scheduledFor: -1 },
  { name: "blog_public_listing" },
);
blogSchema.index(
  { status: 1, category: 1, publishedAt: -1 },
  { name: "blog_public_category" },
);
blogSchema.index(
  { status: 1, frequency: 1, scheduledFor: 1 },
  { name: "blog_admin_planner" },
);

export type BlogRecord = InferSchemaType<typeof blogSchema>;

export const BlogModel =
  (mongoose.models.Blog as Model<BlogRecord> | undefined) ??
  mongoose.model<BlogRecord>("Blog", blogSchema, "blogs");
