import MongoStore from "connect-mongo";
import session from "express-session";
import mongoose from "mongoose";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionMiddleware } from "../src/config/session";

vi.mock("../src/config/database", () => ({
  isDatabaseConnected: () => true,
}));

describe("Mongo session store configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("uses supported connect-mongo expiration options", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("SESSION_TTL_SECONDS", "3600");
    vi.stubEnv("MONGODB_DB_NAME", "sma_test");
    vi.spyOn(mongoose.connection, "getClient").mockReturnValue({} as never);
    const create = vi
      .spyOn(MongoStore, "create")
      .mockReturnValue(new session.MemoryStore() as never);

    const middleware = sessionMiddleware();

    expect(typeof middleware).toBe("function");
    expect(create).toHaveBeenCalledTimes(1);
    const options = create.mock.calls[0][0] as Record<string, unknown>;
    expect(options.collectionName).toBe("admin_sessions");
    expect(options.dbName).toBe("sma_test");
    expect(options.ttl).toBe(3600);
    expect(options.touchAfter).toBe(86_400);
    expect(options.autoRemove).toBe("native");
    expect(options).not.toHaveProperty("createAutoRemoveIdx");
  });
});
