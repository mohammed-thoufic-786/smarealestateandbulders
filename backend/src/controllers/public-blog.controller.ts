import type { RequestHandler } from "express";
import { sendPaginated, sendSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/async-handler";
import { parseWithAppError } from "../validators/parse";
import { publicBlogQuerySchema } from "../validators/blog.validator";
import {
  getPublishedBlogBySlug,
  listPublishedBlogCategories,
  listPublishedBlogs,
} from "../services/blog.service";

export const PUBLIC_BLOG_CACHE_CONTROL =
  "public, max-age=0, s-maxage=300, stale-while-revalidate=600";

export const listPublicBlogs: RequestHandler = asyncHandler(async (request, response) => {
  response.setHeader("Cache-Control", PUBLIC_BLOG_CACHE_CONTROL);
  const query = parseWithAppError(publicBlogQuerySchema, request.query);
  const result = await listPublishedBlogs(query);
  sendPaginated(response, result.items, result, request.id);
});

export const listPublicBlogCategories: RequestHandler = asyncHandler(async (request, response) => {
  response.setHeader("Cache-Control", PUBLIC_BLOG_CACHE_CONTROL);
  const categories = await listPublishedBlogCategories();
  sendSuccess(response, { items: categories }, request.id);
});

export const getPublicBlog: RequestHandler = asyncHandler(async (request, response) => {
  response.setHeader("Cache-Control", PUBLIC_BLOG_CACHE_CONTROL);
  const blog = await getPublishedBlogBySlug(request.params.slug);
  sendSuccess(response, blog, request.id);
});
