import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { LEAD_PRIORITIES, LEAD_SOURCES, LEAD_STATUSES } from "../constants/domain";
import { sanitizeJsonOutput } from "./shared";

const leadNoteSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now, immutable: true },
  },
  { _id: false },
);

const leadSchema = new Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    message: { type: String, trim: true },
    source: { type: String, required: true, enum: LEAD_SOURCES, default: "WEBSITE" },
    interestedProperty: { type: Schema.Types.ObjectId, ref: "Property" },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User" },
    status: { type: String, required: true, enum: LEAD_STATUSES, default: "NEW" },
    priority: { type: String, required: true, enum: LEAD_PRIORITIES, default: "MEDIUM" },
    nextFollowUp: { type: Date },
    notes: { type: [leadNoteSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeJsonOutput },
  },
);

leadSchema.index({ status: 1, createdAt: -1 }, { name: "lead_status_created" });
leadSchema.index({ assignedTo: 1, status: 1 }, { name: "lead_assignee_status" });

export type LeadRecord = InferSchemaType<typeof leadSchema>;

export const LeadModel =
  (mongoose.models.Lead as Model<LeadRecord> | undefined) ??
  mongoose.model<LeadRecord>("Lead", leadSchema, "leads");
