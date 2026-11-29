import mongoose from "mongoose";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  connectDatabase,
  disconnectDatabase,
  getDatabaseHealth,
} from "../src/config/database";
import {
  ActivityLogModel,
  EnquiryModel,
  LeadModel,
  LocationModel,
  PropertyModel,
  SiteVisitModel,
  UserModel,
} from "../src/models";

describe("MongoDB lifecycle", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("registers all domain models on the shared Mongoose connection", () => {
    const models = [
      UserModel,
      PropertyModel,
      EnquiryModel,
      LeadModel,
      SiteVisitModel,
      LocationModel,
      ActivityLogModel,
    ];
    expect(mongoose.models.Location).toBe(LocationModel);
    for (const model of models) {
      expect(model.db).toBe(mongoose.connection);
    }
  });

  it("reports an unconfigured database without connecting", () => {
    vi.stubEnv("MONGODB_URI", "");
    const connectSpy = vi.spyOn(mongoose, "connect");

    expect(getDatabaseHealth()).toEqual({
      configured: false,
      status: "not_configured",
      state: "not_configured",
    });
    expect(connectSpy).not.toHaveBeenCalled();
  });

  it("reports an unavailable database when configured but disconnected", () => {
    vi.stubEnv("MONGODB_URI", "mongodb://example.invalid/sma_test");

    expect(getDatabaseHealth()).toMatchObject({
      configured: true,
      status: "unavailable",
      state: "disconnected",
    });
  });

  it("caches concurrent connection attempts", async () => {
    vi.stubEnv("MONGODB_URI", "mongodb://example.invalid/sma_test");
    const connectSpy = vi.spyOn(mongoose, "connect").mockResolvedValue(mongoose);

    await Promise.all([connectDatabase(), connectDatabase()]);

    expect(connectSpy).toHaveBeenCalledTimes(1);
  });

  it("fails after the configured retry limit", async () => {
    vi.stubEnv("MONGODB_URI", "mongodb://example.invalid/sma_test");
    vi.stubEnv("DB_RETRY_ATTEMPTS", "0");
    const connectSpy = vi.spyOn(mongoose, "connect").mockRejectedValue(new Error("connect failed"));

    await expect(connectDatabase()).rejects.toThrow("MongoDB connection failed after 0 attempt(s)");
    expect(connectSpy).toHaveBeenCalledTimes(1);
  });

  it("disconnects during shutdown", async () => {
    const disconnectSpy = vi.spyOn(mongoose, "disconnect").mockResolvedValue(mongoose);

    await disconnectDatabase();

    expect(disconnectSpy).toHaveBeenCalledTimes(1);
  });
});
