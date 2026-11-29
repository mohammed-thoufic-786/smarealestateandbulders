import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { sanitizeJsonOutput } from "./shared";

const locationSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 220,
    },
    district: { type: String, required: true, trim: true },
    image: { type: String, trim: true },
    intro: { type: String, required: true, trim: true },
    nearbyAreas: { type: [String], default: [] },
    propertySlugs: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeJsonOutput },
  },
);

export type LocationRecord = InferSchemaType<typeof locationSchema>;

export const LocationModel =
  (mongoose.models.Location as Model<LocationRecord> | undefined) ??
  mongoose.model<LocationRecord>("Location", locationSchema, "locations");
