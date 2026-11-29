import { Router } from "express";
import {
  getPublicProperty,
  listPublicProperties,
} from "../controllers/public-property.controller";
import {
  createPublicEnquiryHandler,
  createPublicLeadHandler,
} from "../controllers/public-submission.controller";
import { publicWriteRateLimiter } from "../middleware/rate-limit";

export const publicRouter = Router();

publicRouter.get("/properties", listPublicProperties);
publicRouter.get("/properties/:slug", getPublicProperty);
publicRouter.post("/leads", publicWriteRateLimiter, createPublicLeadHandler);
publicRouter.post("/enquiries", publicWriteRateLimiter, createPublicEnquiryHandler);
