import { Router } from "express";
import { API_PREFIX } from "../constants/http";
import { adminRouter } from "./admin.routes";
import { authRouter } from "./auth.routes";
import { healthRouter } from "./health.routes";
import { publicRouter } from "./public.routes";

export const routes = Router();

routes.use(healthRouter);
routes.use(authRouter);
routes.use(`${API_PREFIX}/public`, publicRouter);
routes.use(`${API_PREFIX}/admin`, adminRouter);
