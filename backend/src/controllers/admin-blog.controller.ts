import type { RequestHandler } from "express";
import { sendPaginated, sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";
import { asyncHandler } from "../utils/async-handler";
import { isDuplicateKeyError } from "../utils/mongo-errors";
import { requireAdmin } from "../utils/request-admin";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { recordAdminAudit } from "../services/audit.service";
import { notifyBlogRevalidation } from "../services/revalidation.service";
import {
  archiveBlog,
  createBlog,
  deleteBlog,
  getBlogById,
  listBlogs,
  publishBlog,
  unpublishBlog,
  updateBlog,
} from "../services/blog.service";
import { parseWithAppError } from "../validators/parse";
import {
  blogQuerySchema,
  createBlogSchema,
  updateBlogSchema,
} from "../validators/blog.validator";

export const listAdminBlogs: RequestHandler = asyncHandler(async (request, response) => {
  const query = parseWithAppError(blogQuerySchema, request.query);
  const result = await listBlogs(query);
  sendPaginated(response, result.items, result, request.id);
});

export const getAdminBlog: RequestHandler = asyncHandler(async (request, response) => {
  const blog = await getBlogById(request.params.id);
  sendSuccess(response, blog, request.id);
});

export const createAdminBlog: RequestHandler = asyncHandler(async (request, response) => {
  const input = parseWithAppError(createBlogSchema, request.body);
  const admin = requireAdmin(request);

  let blog;
  try {
    blog = await createBlog(input, admin.id);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError("Blog slug already exists", HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT);
    }
    throw error;
  }

  await recordAdminAudit({
    actorId: admin.id,
    action: "CREATE",
    targetType: "BLOG",
    targetId: String(blog.id),
    details: { slug: blog.slug, title: blog.title, status: blog.status },
    request,
  });

  await notifyBlogRevalidation(String(blog.slug ?? ""));
  sendSuccess(response, blog, request.id, HTTP_STATUS.CREATED);
});

export const updateAdminBlog: RequestHandler = asyncHandler(async (request, response) => {
  const input = parseWithAppError(updateBlogSchema, request.body);
  const admin = requireAdmin(request);
  const blog = await updateBlog(request.params.id, input, admin.id);

  await recordAdminAudit({
    actorId: admin.id,
    action: "UPDATE",
    targetType: "BLOG",
    targetId: String(blog.id),
    details: { changedFields: Object.keys(input) },
    request,
  });

  await notifyBlogRevalidation(String(blog.slug ?? ""));
  sendSuccess(response, blog, request.id);
});

export const publishAdminBlog: RequestHandler = asyncHandler(async (request, response) => {
  const admin = requireAdmin(request);
  const blog = await publishBlog(request.params.id, admin.id);

  await recordAdminAudit({
    actorId: admin.id,
    action: "PUBLISH",
    targetType: "BLOG",
    targetId: String(blog.id),
    details: { slug: blog.slug },
    request,
  });

  await notifyBlogRevalidation(String(blog.slug ?? ""));
  sendSuccess(response, blog, request.id);
});

export const unpublishAdminBlog: RequestHandler = asyncHandler(async (request, response) => {
  const admin = requireAdmin(request);
  const blog = await unpublishBlog(request.params.id, admin.id);

  await recordAdminAudit({
    actorId: admin.id,
    action: "UNPUBLISH",
    targetType: "BLOG",
    targetId: String(blog.id),
    details: { slug: blog.slug },
    request,
  });

  await notifyBlogRevalidation(String(blog.slug ?? ""));
  sendSuccess(response, blog, request.id);
});

export const archiveAdminBlog: RequestHandler = asyncHandler(async (request, response) => {
  const admin = requireAdmin(request);
  const blog = await archiveBlog(request.params.id, admin.id);

  await recordAdminAudit({
    actorId: admin.id,
    action: "DELETE",
    targetType: "BLOG",
    targetId: String(blog.id),
    details: { slug: blog.slug, status: "ARCHIVED" },
    request,
  });

  await notifyBlogRevalidation(String(blog.slug ?? ""));
  sendSuccess(response, blog, request.id);
});

export const deleteAdminBlog: RequestHandler = asyncHandler(async (request, response) => {
  const admin = requireAdmin(request);
  const result = await deleteBlog(request.params.id, admin.id);

  await recordAdminAudit({
    actorId: admin.id,
    action: "DELETE",
    targetType: "BLOG",
    targetId: result.id,
    details: { slug: result.slug, permanent: true },
    request,
  });

  await notifyBlogRevalidation(result.slug);
  sendSuccess(response, { id: result.id, deleted: true }, request.id);
});
