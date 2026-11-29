import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";

const app = createApp();

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Phase 2 Express app", () => {
  it("exposes liveness and readiness endpoints", async () => {
    const live = await request(app).get("/healthz");
    expect(live.status).toBe(200);
    expect(live.body.success).toBe(true);
    expect(live.body.data.status).toBe("ok");
    expect(live.headers["x-request-id"]).toBeTruthy();

    vi.stubEnv("MONGODB_URI", "");
    const ready = await request(app).get("/api/v1/health/ready");
    expect(ready.status).toBe(200);
    expect(ready.body.success).toBe(true);
    expect(ready.body.data.status).toBe("ready");
    expect(ready.body.data.checks.configuration).toBe("ok");
  });

  it("sets baseline security headers", async () => {
    const response = await request(app).get("/healthz");

    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(response.headers["x-powered-by"]).toBeUndefined();
  });

  it("allows the exact frontend origin with credentials", async () => {
    const response = await request(app)
      .get("/healthz")
      .set("Origin", "http://localhost:3000");

    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
    expect(response.headers["vary"]).toContain("Origin");
  });

  it("does not allow unknown origins", async () => {
    const response = await request(app)
      .get("/healthz")
      .set("Origin", "https://unexpected.example");

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("returns structured JSON errors", async () => {
    const missing = await request(app).get("/api/v1/does-not-exist");
    expect(missing.status).toBe(404);
    expect(missing.body.success).toBe(false);
    expect(missing.body.error.code).toBe("NOT_FOUND");
    expect(missing.body.requestId).toBeTruthy();

    const invalidJson = await request(app)
      .post("/api/v1/does-not-exist")
      .set("Content-Type", "application/json")
      .send("{");

    expect(invalidJson.status).toBe(400);
    expect(invalidJson.body.error.code).toBe("INVALID_JSON");
    expect(invalidJson.body).not.toHaveProperty("stack");
  });
});
