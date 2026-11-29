import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { ACTIVITY_ACTIONS, AUDIT_TARGET_TYPES } from "../constants/domain";
import { redactSensitiveData } from "../utils/redact";
import { sanitizeJsonOutput } from "./shared";

const activityLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, enum: ACTIVITY_ACTIONS },
    targetType: { type: String, required: true, enum: AUDIT_TARGET_TYPES },
    targetId: { type: Schema.Types.ObjectId },
    details: {
      type: Schema.Types.Mixed,
      default: {},
      set: (value: unknown) => redactSensitiveData(value),
    },
    ipAddress: { type: String, trim: true },
    userAgent: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now, immutable: true },
  },
  {
    timestamps: false,
    toJSON: { transform: sanitizeJsonOutput },
  },
);

activityLogSchema.index({ createdAt: -1 }, { name: "activity_created" });

export type ActivityLogRecord = InferSchemaType<typeof activityLogSchema>;

export const ActivityLogModel =
  (mongoose.models.ActivityLog as Model<ActivityLogRecord> | undefined) ??
  mongoose.model<ActivityLogRecord>("ActivityLog", activityLogSchema, "activity_logs");
