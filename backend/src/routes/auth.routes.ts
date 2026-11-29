import { Router } from "express";
import { API_PREFIX } from "../constants/http";
import { getCsrfToken, login, logout, me } from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth";
import { authRateLimiter } from "../middleware/rate-limit";

export const authRouter = Router();

authRouter.get(`${API_PREFIX}/auth/csrf`, getCsrfToken);
authRouter.post(`${API_PREFIX}/auth/login`, authRateLimiter, login);
authRouter.post(`${API_PREFIX}/auth/logout`, logout);
authRouter.get(`${API_PREFIX}/auth/me`, requireAuth, me);
