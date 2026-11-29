import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BACKEND_ENV_PATH, loadBackendEnv, parseEnv } from "../src/config/env";

describe("backend environment validation", () => {
  it("loads an explicit backend-relative env file without depending on cwd", () => {
    expect(path.basename(BACKEND_ENV_PATH)).toBe(".env");
    expect(path.basename(path.dirname(BACKEND_ENV_PATH))).toBe("backend");

    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "sma-env-"));
    const envPath = path.join(directory, ".env");
    fs.writeFileSync(envPath, "SMA_ENV_LOAD_TEST=loaded\n", "utf8");

    try {
      loadBackendEnv(envPath);
      expect(process.env.SMA_ENV_LOAD_TEST).toBe("loaded");
    } finally {
      delete process.env.SMA_ENV_LOAD_TEST;
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  it("uses safe local defaults", () => {
    const env = parseEnv({
      NODE_ENV: "test",
      PORT: "5000",
      FRONTEND_ORIGIN: "http://localhost:3000",
    });

    expect(env.PORT).toBe(5000);
    expect(env.FRONTEND_ORIGIN).toBe("http://localhost:3000");
    expect(env.TRUST_PROXY).toBe("false");
  });

  it("rejects invalid ports", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "test",
        PORT: "70000",
      }),
    ).toThrow(/PORT/);
  });

  it("rejects invalid database configuration", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "test",
        MONGODB_URI: "postgres://example.invalid/sma",
      }),
    ).toThrow(/MONGODB_URI/);

    expect(() =>
      parseEnv({
        NODE_ENV: "test",
        DB_MIN_POOL_SIZE: "20",
        DB_MAX_POOL_SIZE: "10",
      }),
    ).toThrow(/DB_MIN_POOL_SIZE/);

    expect(() =>
      parseEnv({
        NODE_ENV: "test",
        DB_WAIT_QUEUE_TIMEOUT_MS: "30000",
        DB_SOCKET_TIMEOUT_MS: "10000",
      }),
    ).toThrow(/DB_WAIT_QUEUE_TIMEOUT_MS/);
  });

  it("requires a revalidation secret when a revalidation URL is configured", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "test",
        REVALIDATE_URL: "https://www.smarealestates.com",
      }),
    ).toThrow(/REVALIDATE_SECRET/);
  });

  it("requires production secrets and HTTPS frontend origin", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        PORT: "5000",
        FRONTEND_ORIGIN: "https://www.smarealestates.com",
      }),
    ).toThrow(/SESSION_SECRET or JWT_SECRET/);

    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        PORT: "5000",
        FRONTEND_ORIGIN: "http://www.smarealestates.com",
        SESSION_SECRET: "a-long-enough-test-session-secret",
        MONGODB_URI: "mongodb://example.invalid/sma",
      }),
    ).toThrow(/FRONTEND_ORIGIN/);
  });

  it("accepts JWT_SECRET as the production auth secret", () => {
    const env = parseEnv({
      NODE_ENV: "production",
      FRONTEND_ORIGIN: "https://www.smarealestates.com",
      JWT_SECRET: "a-long-enough-test-jwt-secret-for-validation",
      MONGODB_URI: "mongodb://example.invalid/sma",
      CLOUDINARY_CLOUD_NAME: "test-cloud",
      CLOUDINARY_API_KEY: "test-key",
      CLOUDINARY_API_SECRET: "test-secret",
    });

    expect(env.SESSION_SECRET).toBeUndefined();
    expect(env.JWT_SECRET).toBe("a-long-enough-test-jwt-secret-for-validation");
  });

  it("rejects short auth secrets and invalid Cloudinary size limits", () => {
    expect(() =>
      parseEnv({ NODE_ENV: "test", JWT_SECRET: "short" }),
    ).toThrow(/JWT_SECRET/);
    expect(() =>
      parseEnv({ NODE_ENV: "test", CLOUDINARY_MAX_FILE_SIZE_BYTES: "0" }),
    ).toThrow(/CLOUDINARY_MAX_FILE_SIZE_BYTES/);
  });

  it("requires Cloudinary credentials in production", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        FRONTEND_ORIGIN: "https://www.smarealestates.com",
        SESSION_SECRET: "a-long-enough-test-session-secret",
        MONGODB_URI: "mongodb://example.invalid/sma",
      }),
    ).toThrow(/CLOUDINARY_CLOUD_NAME/);
  });
});
