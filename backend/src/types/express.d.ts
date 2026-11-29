import "express-session";
import type { UserRole } from "../constants/domain";

export interface AdminSessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

declare module "express-session" {
  interface SessionData {
    adminUserId?: string;
    csrfToken?: string;
  }
}

declare module "express-serve-static-core" {
  interface Request {
    id: string;
    admin?: AdminSessionUser;
  }
}
