import type { RequestHandler } from "express";
import { sendPaginated, sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";
import { asyncHandler } from "../utils/async-handler";
import { isDuplicateKeyError } from "../utils/mongo-errors";
import { requireAdmin } from "../utils/request-admin";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { recordAdminAudit } from "../services/audit.service";
import { notifyPropertyRevalidation } from "../services/revalidation.service";
import {
  archiveProperty,
  createProperty,
  getPropertyById,
  listProperties,
  updateProperty,
} from "../services/property.service";
import { parseWithAppError } from "../validators/parse";
import {
  createPropertySchema,
  propertyQuerySchema,
  updatePropertySchema,
} from "../validators/property.validator";

export const listAdminProperties: RequestHandler = asyncHandler(async (request, response) => {
  const query = parseWithAppError(propertyQuerySchema, request.query);
  const result = await listProperties(query);
  sendPaginated(response, result.items, result, request.id);
});

export const getAdminProperty: RequestHandler = asyncHandler(async (request, response) => {
  const property = await getPropertyById(request.params.id);
  sendSuccess(response, property, request.id);
});

export const createAdminProperty: RequestHandler = asyncHandler(async (request, response) => {
  const input = parseWithAppError(createPropertySchema, request.body);
  const admin = requireAdmin(request);

  let property;
  try {
    property = await createProperty(input, admin.id);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError("Property slug already exists", HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT);
    }
    throw error;
  }

  await recordAdminAudit({
    actorId: admin.id,
    action: "CREATE",
    targetType: "PROPERTY",
    targetId: String(property.id),
    details: { slug: property.slug, title: property.title },
    request,
  });

  await notifyPropertyRevalidation(String(property.slug ?? ""));
  sendSuccess(response, property, request.id, HTTP_STATUS.CREATED);
});

export const updateAdminProperty: RequestHandler = asyncHandler(async (request, response) => {
  const input = parseWithAppError(updatePropertySchema, request.body);
  const admin = requireAdmin(request);
  const property = await updateProperty(request.params.id, input, admin.id);

  await recordAdminAudit({
    actorId: admin.id,
    action: "UPDATE",
    targetType: "PROPERTY",
    targetId: String(property.id),
    details: { changedFields: Object.keys(input) },
    request,
  });

  await notifyPropertyRevalidation(String(property.slug ?? ""));
  sendSuccess(response, property, request.id);
});

export const archiveAdminProperty: RequestHandler = asyncHandler(async (request, response) => {
  const admin = requireAdmin(request);
  const property = await archiveProperty(request.params.id, admin.id);

  await recordAdminAudit({
    actorId: admin.id,
    action: "DELETE",
    targetType: "PROPERTY",
    targetId: String(property.id),
    details: { publicationStatus: "ARCHIVED" },
    request,
  });

  await notifyPropertyRevalidation(String(property.slug ?? ""));
  sendSuccess(response, property, request.id);
});
