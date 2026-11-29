import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { USER_ROLES } from "../constants/domain";
import { sanitizeJsonOutput } from "./shared";

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      required: true,
      enum: USER_ROLES,
      default: "STAFF",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeJsonOutput },
  },
);

export type UserRecord = InferSchemaType<typeof userSchema>;

export const UserModel =
  (mongoose.models.User as Model<UserRecord> | undefined) ??
  mongoose.model<UserRecord>("User", userSchema, "users");
