import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { SITE_VISIT_STATUSES } from "../constants/domain";
import { sanitizeJsonOutput } from "./shared";

const siteVisitHistorySchema = new Schema(
  {
    status: { type: String, required: true, enum: SITE_VISIT_STATUSES },
    note: { type: String, trim: true },
    actor: { type: Schema.Types.ObjectId, ref: "User" },
    createdAt: { type: Date, default: Date.now, immutable: true },
  },
  { _id: false },
);

const siteVisitSchema = new Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    message: { type: String, trim: true, maxlength: 4000 },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property" },
    propertyTitle: { type: String, trim: true, maxlength: 240 },
    propertySlug: { type: String, trim: true, lowercase: true, maxlength: 220 },
    preferredDate: { type: Date, required: true },
    preferredTime: { type: String, required: true, trim: true, maxlength: 8 },
    contactPreference: {
      type: String,
      required: true,
      enum: ["call", "whatsapp", "email"],
    },
    status: {
      type: String,
      required: true,
      enum: SITE_VISIT_STATUSES,
      default: "REQUESTED",
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User" },
    notes: { type: String, trim: true, maxlength: 4000 },
    internalNotes: { type: String, trim: true, select: false },
    history: { type: [siteVisitHistorySchema], default: [] },
    legacyId: { type: String, trim: true },
    sourceKey: { type: String, trim: true },
    dedupeKey: { type: String, trim: true },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeJsonOutput },
  },
);

siteVisitSchema.index({ status: 1, createdAt: -1 }, { name: "site_visit_status_created" });
siteVisitSchema.index({ assignedTo: 1, status: 1 }, { name: "site_visit_assignee_status" });
siteVisitSchema.index({ propertyId: 1, createdAt: -1 }, { name: "site_visit_property_created" });
siteVisitSchema.index({ sourceKey: 1 }, { name: "site_visit_source_key", unique: true, sparse: true });
siteVisitSchema.index({ dedupeKey: 1 }, { name: "site_visit_dedupe_key", unique: true, sparse: true });

export type SiteVisitRecord = InferSchemaType<typeof siteVisitSchema>;

export const SiteVisitModel =
  (mongoose.models.SiteVisit as Model<SiteVisitRecord> | undefined) ??
  mongoose.model<SiteVisitRecord>("SiteVisit", siteVisitSchema, "site_visits");
