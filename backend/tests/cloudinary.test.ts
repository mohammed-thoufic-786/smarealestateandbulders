import { createHash } from "node:crypto";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { ActivityLogModel, UserModel } from "../src/models";
import { hashPassword } from "../src/services/password.service";

const app = createApp();

function selectExecQuery<T>(value: T) {
  return {
    select: () => ({
      exec: async () => value,
    }),
  } as never;
}

function execQuery<T>(value: T) {
  return {
    exec: async () => value,
  } as never;
}

async function authenticatedAgent() {
  const admin = new UserModel({
    name: "Site Admin",
    email: "admin@example.com",
    passwordHash: await hashPassword("StrongPassword123!"),
    role: "SUPER_ADMIN",
    isActive: true,
  });

  vi.spyOn(UserModel, "findOne").mockReturnValue(selectExecQuery(admin));
  vi.spyOn(UserModel, "findById").mockReturnValue(selectExecQuery(admin));
  vi.spyOn(UserModel, "updateOne").mockReturnValue(execQuery({ acknowledged: true }));
  vi.spyOn(ActivityLogModel, "create").mockResolvedValue({} as never);

  const agent = request.agent(app);
  const csrf = await agent.get("/api/v1/auth/csrf");
  const login = await agent
    .post("/api/v1/auth/login")
    .set("x-csrf-token", csrf.body.data.csrfToken)
    .send({ email: "admin@example.com", password: "StrongPassword123!" });

  expect(login.status).toBe(200);
  return { agent, csrfToken: csrf.body.data.csrfToken as string };
}

const validUpload = {
  fileName: "Plot Photo.jpg",
  mimeType: "image/jpeg",
  sizeBytes: 245_000,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("Phase 6 Cloudinary management", () => {
  beforeEach(() => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "test-cloud");
    vi.stubEnv("CLOUDINARY_API_KEY", "test-key");
    vi.stubEnv("CLOUDINARY_API_SECRET", "test-secret");
    vi.stubEnv("CLOUDINARY_UPLOAD_FOLDER", "sma-real-estates");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("rejects unauthenticated upload signing", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const response = await agent
      .post("/api/v1/admin/uploads/sign")
      .set("x-csrf-token", csrf.body.data.csrfToken)
      .send(validUpload);

    expect(response.status).toBe(401);
  });

  it("signs uploads without exposing the API secret", async () => {
    const { agent, csrfToken } = await authenticatedAgent();

    const response = await agent
      .post("/api/v1/admin/uploads/sign")
      .set("x-csrf-token", csrfToken)
      .send(validUpload);

    expect(response.status).toBe(200);
    expect(response.body.data.cloudName).toBe("test-cloud");
    expect(response.body.data.apiKey).toBe("test-key");
    expect(response.body.data.folder).toBe("sma-real-estates/properties");
    expect(response.body.data.publicId).toBe("Plot-Photo");
    expect(response.body.data.uploadUrl).toBe(
      "https://api.cloudinary.com/v1_1/test-cloud/image/upload",
    );
    expect(response.body.data).not.toHaveProperty("apiSecret");
    expect(response.body.data.allowedFormats).toEqual(["jpg", "jpeg", "png", "webp"]);
    expect(response.body.data.maxFileSizeBytes).toBe(10_485_760);

    const payload = [
      `allowed_formats=${response.body.data.allowedFormats.join(",")}`,
      `folder=${response.body.data.folder}`,
      `overwrite=${response.body.data.overwrite}`,
      `public_id=${response.body.data.publicId}`,
      `timestamp=${response.body.data.timestamp}`,
    ]
      .sort()
      .join("&");
    const expected = createHash("sha1").update(`${payload}test-secret`).digest("hex");
    expect(response.body.data.signature).toBe(expected);
  });

  it("rejects oversized and unsupported images before signing", async () => {
    const { agent, csrfToken } = await authenticatedAgent();

    const oversized = await agent
      .post("/api/v1/admin/uploads/sign")
      .set("x-csrf-token", csrfToken)
      .send({ ...validUpload, sizeBytes: 20_000_000 });
    expect(oversized.status).toBe(400);

    const unsupported = await agent
      .post("/api/v1/admin/uploads/sign")
      .set("x-csrf-token", csrfToken)
      .send({ ...validUpload, fileName: "plot.gif", mimeType: "image/gif" });
    expect(unsupported.status).toBe(422);
  });

  it("rejects folders outside the configured root", async () => {
    const { agent, csrfToken } = await authenticatedAgent();

    const response = await agent
      .post("/api/v1/admin/uploads/sign")
      .set("x-csrf-token", csrfToken)
      .send({ ...validUpload, folder: "another-site/properties" });

    expect(response.status).toBe(400);
  });

  it("reports unavailable when Cloudinary is not configured", async () => {
    vi.stubEnv("CLOUDINARY_API_SECRET", "");
    const { agent, csrfToken } = await authenticatedAgent();

    const response = await agent
      .post("/api/v1/admin/uploads/sign")
      .set("x-csrf-token", csrfToken)
      .send(validUpload);

    expect(response.status).toBe(503);
  });

  it("lists assets through the Cloudinary Admin API", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        resources: [
          {
            public_id: "sma-real-estates/properties/plot-photo",
            secure_url: "https://res.cloudinary.com/test-cloud/image/upload/plot-photo.jpg",
            url: "http://res.cloudinary.com/test-cloud/image/upload/plot-photo.jpg",
            width: 1200,
            height: 800,
            format: "jpg",
            bytes: 245000,
            created_at: "2026-01-01T00:00:00Z",
            folder: "sma-real-estates/properties",
          },
        ],
        next_cursor: "next-cursor",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { agent } = await authenticatedAgent();

    const response = await agent.get("/api/v1/admin/uploads?maxResults=10");

    expect(response.status).toBe(200);
    expect(response.body.data.items[0]).toMatchObject({
      publicId: "sma-real-estates/properties/plot-photo",
      width: 1200,
      height: 800,
      format: "jpg",
    });
    expect(response.body.data.nextCursor).toBe("next-cursor");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(url).toContain("/resources/image");
    expect(url).toContain("prefix=sma-real-estates%2F");
    expect(headers.Authorization).toBe(
      `Basic ${Buffer.from("test-key:test-secret").toString("base64")}`,
    );
  });

  it("deletes assets only inside the configured folder", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ deleted: { "sma-real-estates/properties/plot-photo": "ok" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { agent, csrfToken } = await authenticatedAgent();

    const response = await agent
      .delete("/api/v1/admin/uploads")
      .set("x-csrf-token", csrfToken)
      .send({ publicId: "sma-real-estates/properties/plot-photo" });

    expect(response.status).toBe(200);
    expect(response.body.data.deleted).toEqual({
      "sma-real-estates/properties/plot-photo": "ok",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/resources/image/upload");
    expect(init.method).toBe("DELETE");
    expect(decodeURIComponent(String(init.body))).toBe(
      "public_ids[]=sma-real-estates/properties/plot-photo",
    );
  });

  it("rejects path traversal in delete public IDs", async () => {
    const { agent, csrfToken } = await authenticatedAgent();

    const response = await agent
      .delete("/api/v1/admin/uploads")
      .set("x-csrf-token", csrfToken)
      .send({ publicId: "../secret-asset" });

    expect(response.status).toBe(422);
  });
});
