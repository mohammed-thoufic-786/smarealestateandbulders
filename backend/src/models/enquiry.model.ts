import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { ENQUIRY_SOURCES, ENQUIRY_STATUSES } from "../constants/domain";
import { sanitizeJsonOutput } from "./shared";

const enquiryHistorySchema = new Schema(
  {
    status: { type: String, required: true, enum: ENQUIRY_STATUSES },
    note: { type: String, trim: true },
    actor: { type: Schema.Types.ObjectId, ref: "User" },
    createdAt: { type: Date, default: Date.now, immutable: true },
  },
  { _id: false },
);

const enquirySchema = new Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    message: { type: String, required: true, trim: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property" },
    propertyTitle: { type: String, trim: true, maxlength: 240 },
    enquirySource: {
      type: String,
      required: true,
      enum: ENQUIRY_SOURCES,
      default: "WEBSITE",
    },
    enquiryStatus: {
      type: String,
      required: true,
      enum: ENQUIRY_STATUSES,
      default: "NEW",
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User" },
    followUpDate: { type: Date },
    internalNotes: { type: String, trim: true, select: false },
    history: { type: [enquiryHistorySchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeJsonOutput },
  },
);

enquirySchema.index({ enquiryStatus: 1, createdAt: -1 }, { name: "enquiry_status_created" });
enquirySchema.index({ assignedTo: 1, enquiryStatus: 1 }, { name: "enquiry_assignee_status" });
enquirySchema.index({ propertyId: 1, createdAt: -1 }, { name: "enquiry_property_created" });

export type EnquiryRecord = InferSchemaType<typeof enquirySchema>;

export const EnquiryModel =
  (mongoose.models.Enquiry as Model<EnquiryRecord> | undefined) ??
  mongoose.model<EnquiryRecord>("Enquiry", enquirySchema, "enquiries");
