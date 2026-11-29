import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  delete process.env.RATE_LIMIT_MAX;
  delete process.env.RATE_LIMIT_WINDOW_MS;
  vi.resetModules();
});

describe("backend rate limiting", () => {
  it("returns 429 after the configured request limit", async () => {
    vi.resetModules();
    process.env.RATE_LIMIT_MAX = "2";
    process.env.RATE_LIMIT_WINDOW_MS = "60000";

    const { createApp } = await import("../src/app");
    const app = createApp();

    const first = await request(app).get("/api/v1/limited-check");
    const second = await request(app).get("/api/v1/limited-check");
    const third = await request(app).get("/api/v1/limited-check");

    expect(first.status).toBe(404);
    expect(second.status).toBe(404);
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe("RATE_LIMITED");
  }, 10_000);
});
