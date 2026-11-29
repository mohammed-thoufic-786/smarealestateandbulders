import type { Request } from "express";
import { Types } from "mongoose";
import { logger } from "../config/logger";
import type { ActivityAction, AuditTargetType } from "../constants/domain";
import { ActivityLogModel } from "../models";
import { safeErrorMessage } from "../utils/redact";

interface RecordAuditEventInput {
  actor: string | Types.ObjectId;
  action: ActivityAction;
  targetType: AuditTargetType;
  targetId?: string | Types.ObjectId;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export async function recordAuditEvent(input: RecordAuditEventInput): Promise<void> {
  await ActivityLogModel.create({
    actor: input.actor,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    details: input.details ?? {},
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
}

export async function recordAdminAudit(input: {
  actorId: string;
  action: ActivityAction;
  targetType: AuditTargetType;
  targetId?: string;
  details?: Record<string, unknown>;
  request: Request;
}): Promise<void> {
  try {
    await recordAuditEvent({
      actor: input.actorId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      details: input.details,
      ipAddress: input.request.ip,
      userAgent: input.request.header("user-agent"),
    });
  } catch (error) {
    logger.warn({ errorMessage: safeErrorMessage(error) }, "Admin audit log write failed");
  }
}
