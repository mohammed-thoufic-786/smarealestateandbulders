import type { NextFunction, Request, Response } from "express";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { USER_ROLES } from "../src/constants/domain";
import { requireRole } from "../src/middleware/auth";
import { ActivityLogModel, UserModel } from "../src/models";
import { hashPassword } from "../src/services/password.service";

const app = createApp();

function mockQuery<T>(value: T) {
  return {
    select: () => ({
      exec: async () => value,
    }),
  } as never;
}

function mockCommand<T>(value: T) {
  return {
    exec: async () => value,
  } as never;
}

describe("Phase 4 admin authentication", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("issues a CSRF token and session cookie", async () => {
    const response = await request(app).get("/api/v1/auth/csrf");

    expect(response.status).toBe(200);
    expect(response.body.data.csrfToken).toMatch(/^[a-f0-9]{64}$/);
    expect(response.headers["set-cookie"]?.join(" ")).toContain("sma.admin.sid=");
    expect(response.headers["set-cookie"]?.join(" ")).toContain("sma.csrf=");
  });

  it("rejects login without a CSRF token", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "admin@example.com", password: "StrongPassword123!" });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CSRF_INVALID");
  });

  it("rejects invalid credentials", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    vi.spyOn(UserModel, "findOne").mockReturnValue(mockQuery(null));

    const response = await agent
      .post("/api/v1/auth/login")
      .set("x-csrf-token", csrf.body.data.csrfToken)
      .send({ email: "admin@example.com", password: "WrongPassword123!" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("supports login, authenticated session access, and logout", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const passwordHash = await hashPassword("StrongPassword123!");
    const user = new UserModel({
      name: "Site Admin",
      email: "admin@example.com",
      passwordHash,
      role: "SUPER_ADMIN",
      isActive: true,
    });

    vi.spyOn(UserModel, "findOne").mockReturnValue(mockQuery(user));
    vi.spyOn(UserModel, "findById").mockReturnValue(mockQuery(user));
    vi.spyOn(UserModel, "updateOne").mockReturnValue(mockCommand({ acknowledged: true }));
    vi.spyOn(ActivityLogModel, "create").mockResolvedValue({} as never);

    const login = await agent
      .post("/api/v1/auth/login")
      .set("x-csrf-token", csrf.body.data.csrfToken)
      .send({ email: "ADMIN@example.com", password: "StrongPassword123!" });

    expect(login.status).toBe(200);
    expect(login.body.data.admin).toEqual({
      id: user._id.toString(),
      name: "Site Admin",
      email: "admin@example.com",
      role: "SUPER_ADMIN",
    });
    expect(login.body.data.admin).not.toHaveProperty("passwordHash");

    const me = await agent.get("/api/v1/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.data.admin.email).toBe("admin@example.com");

    const logout = await agent
      .post("/api/v1/auth/logout")
      .set("x-csrf-token", csrf.body.data.csrfToken);
    expect(logout.status).toBe(200);

    const meAfterLogout = await agent.get("/api/v1/auth/me");
    expect(meAfterLogout.status).toBe(401);
  });

  it("enforces role authorization", () => {
    const middleware = requireRole(...USER_ROLES);
    const next = vi.fn() as unknown as NextFunction;
    const response = {} as Response;
    const allowedRequest = { admin: { role: "STAFF" } } as unknown as Request;

    middleware(allowedRequest, response, next);
    expect(next).toHaveBeenCalledTimes(1);

    const deniedNext = vi.fn() as unknown as NextFunction;
    const deniedRequest = { admin: { role: "STAFF" } } as unknown as Request;
    requireRole("SUPER_ADMIN")(deniedRequest, response, deniedNext);

    expect(deniedNext).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: "FORBIDDEN" }),
    );
  });
});
