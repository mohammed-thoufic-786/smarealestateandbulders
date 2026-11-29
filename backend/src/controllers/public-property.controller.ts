import type { RequestHandler } from "express";
import { sendPaginated, sendSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/async-handler";
import { parseWithAppError } from "../validators/parse";
import { publicPropertyQuerySchema } from "../validators/public.validator";
import {
  getPublishedPropertyBySlug,
  listPublishedProperties,
} from "../services/public-property.service";

export const PUBLIC_CACHE_CONTROL =
  "public, max-age=0, s-maxage=300, stale-while-revalidate=600";

export const listPublicProperties: RequestHandler = asyncHandler(async (request, response) => {
  response.setHeader("Cache-Control", PUBLIC_CACHE_CONTROL);
  const query = parseWithAppError(publicPropertyQuerySchema, request.query);
  const result = await listPublishedProperties(query);
  sendPaginated(response, result.items, result, request.id);
});

export const getPublicProperty: RequestHandler = asyncHandler(async (request, response) => {
  response.setHeader("Cache-Control", PUBLIC_CACHE_CONTROL);
  const property = await getPublishedPropertyBySlug(request.params.slug);
  sendSuccess(response, property, request.id);
});
