import { randomBytes } from "node:crypto";
import type { HydratedDocument } from "mongoose";
import { USER_ROLES, type UserRole } from "../constants/domain";
import { UserModel, type UserRecord } from "../models";
import { hashPassword, verifyPassword } from "./password.service";

export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

let dummyHashPromise: Promise<string> | null = null;

function getDummyHash(): Promise<string> {
  dummyHashPromise ??= hashPassword(randomBytes(32).toString("hex"));
  return dummyHashPromise;
}

export function toAuthenticatedAdmin(user: HydratedDocument<UserRecord>): AuthenticatedAdmin {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role as UserRole,
  };
}

export async function authenticateAdmin(
  email: string,
  password: string,
): Promise<AuthenticatedAdmin | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await UserModel.findOne({ email: normalizedEmail }).select("+passwordHash").exec();

  if (!user || !user.isActive || !user.passwordHash || !USER_ROLES.includes(user.role as UserRole)) {
    await verifyPassword(password, await getDummyHash());
    return null;
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) return null;

  const lastLoginAt = new Date();
  user.lastLoginAt = lastLoginAt;
  await UserModel.updateOne({ _id: user._id }, { $set: { lastLoginAt } }).exec();

  return toAuthenticatedAdmin(user);
}
