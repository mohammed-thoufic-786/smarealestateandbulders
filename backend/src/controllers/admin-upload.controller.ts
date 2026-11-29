import type { RequestHandler } from "express";
import { HTTP_STATUS } from "../constants/http";
import { recordAdminAudit } from "../services/audit.service";
import { notifyPropertyRevalidation } from "../services/revalidation.service";
import {
  createSignedUpload,
  deleteCloudinaryAsset,
  listCloudinaryAssets,
} from "../services/cloudinary.service";
import { requireAdmin } from "../utils/request-admin";
import { sendSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/async-handler";
import { parseWithAppError } from "../validators/parse";
import {
  deleteUploadSchema,
  listUploadsQuerySchema,
  signUploadSchema,
} from "../validators/cloudinary.validator";

export const createAdminUploadSignature: RequestHandler = asyncHandler(async (request, response) => {
  const input = parseWithAppError(signUploadSchema, request.body);
  sendSuccess(response, createSignedUpload(input), request.id);
});

export const listAdminUploads: RequestHandler = asyncHandler(async (request, response) => {
  const query = parseWithAppError(listUploadsQuerySchema, request.query);
  const result = await listCloudinaryAssets(query);
  sendSuccess(response, result, request.id);
});

export const deleteAdminUpload: RequestHandler = asyncHandler(async (request, response) => {
  const input = parseWithAppError(deleteUploadSchema, request.body);
  const admin = requireAdmin(request);
  const result = await deleteCloudinaryAsset(input.publicId);

  await recordAdminAudit({
    actorId: admin.id,
    action: "DELETE",
    targetType: "UPLOAD",
    targetId: input.publicId,
    details: { deletedKeys: Object.keys(result.deleted) },
    request,
  });

  await notifyPropertyRevalidation();
  sendSuccess(response, result, request.id, HTTP_STATUS.OK);
});
