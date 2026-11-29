import { Router } from "express";
import { liveness, readiness } from "../controllers/health.controller";
import { API_PREFIX } from "../constants/http";

export const healthRouter = Router();

healthRouter.get("/healthz", liveness);
healthRouter.get("/readyz", readiness);
healthRouter.get(`${API_PREFIX}/health/live`, liveness);
healthRouter.get(`${API_PREFIX}/health/ready`, readiness);
