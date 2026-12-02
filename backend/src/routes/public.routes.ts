import { Router } from "express";
import {
  getPublicBlog,
  listPublicBlogCategories,
  listPublicBlogs,
} from "../controllers/public-blog.controller";
import {
  getPublicProperty,
  listPublicProperties,
} from "../controllers/public-property.controller";
import {
  createPublicEnquiryHandler,
  createPublicLeadHandler,
  createPublicSiteVisitHandler,
} from "../controllers/public-submission.controller";
import { publicWriteRateLimiter } from "../middleware/rate-limit";

export const publicRouter = Router();

publicRouter.get("/properties", listPublicProperties);
publicRouter.get("/properties/:slug", getPublicProperty);
publicRouter.get("/blog", listPublicBlogs);
publicRouter.get("/blog/categories", listPublicBlogCategories);
publicRouter.get("/blog/:slug", getPublicBlog);
publicRouter.post("/leads", publicWriteRateLimiter, createPublicLeadHandler);
publicRouter.post("/enquiries", publicWriteRateLimiter, createPublicEnquiryHandler);
publicRouter.post("/site-visits", publicWriteRateLimiter, createPublicSiteVisitHandler);
