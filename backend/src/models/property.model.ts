import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import {
  AREA_UNITS,
  FACING_DIRECTIONS,
  LISTING_TYPES,
  PRICE_UNITS,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  PUBLICATION_STATUSES,
} from "../constants/domain";
import { sanitizeJsonOutput } from "./shared";

const propertyImageSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true },
    alt: { type: String, default: "", trim: true },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    order: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false },
  },
  { _id: false },
);

const propertyDocumentSchema = new Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, trim: true },
    verified: { type: Boolean, default: false },
  },
  { _id: false },
);

const propertySchema = new Schema(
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
    description: { type: String, required: true, trim: true },
    propertyType: { type: String, required: true, enum: PROPERTY_TYPES },
    listingType: { type: String, required: true, enum: LISTING_TYPES },
    price: { type: Number, required: true, min: 0 },
    priceUnit: { type: String, required: true, enum: PRICE_UNITS, default: "TOTAL" },
    location: { type: String, required: true, trim: true },
    shortLocation: { type: String, trim: true, maxlength: 160 },
    district: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true, default: "Tamil Nadu" },
    address: { type: String, required: true, trim: true },
    pincode: { type: String, trim: true, maxlength: 20 },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    landArea: { type: Number, min: 0 },
    areaUnit: { type: String, enum: AREA_UNITS, default: "SQFT" },
    bedrooms: { type: Number, min: 0 },
    bathrooms: { type: Number, min: 0 },
    facing: { type: String, enum: FACING_DIRECTIONS },
    amenities: { type: [String], default: [] },
    images: { type: [propertyImageSchema], default: [] },
    documents: { type: [propertyDocumentSchema], default: [] },
    approvalNotes: { type: String, trim: true },
    dtcpNumber: { type: String, trim: true, maxlength: 80 },
    featuredImage: { type: String, trim: true },
    propertyStatus: {
      type: String,
      required: true,
      enum: PROPERTY_STATUSES,
      default: "AVAILABLE",
    },
    publicationStatus: {
      type: String,
      required: true,
      enum: PUBLICATION_STATUSES,
      default: "DRAFT",
    },
    featured: { type: Boolean, default: false },
    seoTitle: { type: String, trim: true, maxlength: 60 },
    seoDescription: { type: String, trim: true, maxlength: 160 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeJsonOutput },
  },
);

propertySchema.index(
  { title: "text", description: "text", location: "text", city: "text" },
  { weights: { title: 5, city: 3, location: 2, description: 1 }, name: "property_text_search" },
);
propertySchema.index(
  { publicationStatus: 1, propertyStatus: 1, createdAt: -1 },
  { name: "property_public_listing" },
);
propertySchema.index(
  { publicationStatus: 1, propertyStatus: 1, price: 1 },
  { name: "property_public_price" },
);
propertySchema.index(
  { publicationStatus: 1, propertyStatus: 1, featured: -1, createdAt: -1 },
  { name: "property_public_featured_recent_v2" },
);

export type PropertyRecord = InferSchemaType<typeof propertySchema>;

export const PropertyModel =
  (mongoose.models.Property as Model<PropertyRecord> | undefined) ??
  mongoose.model<PropertyRecord>("Property", propertySchema, "properties");
