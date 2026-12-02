import { Types } from "mongoose";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { BlogModel } from "../src/models";
import { notifyBlogRevalidationWithRetry } from "../src/services/revalidation.service";
import { publishDueScheduledBlogs } from "../src/services/scheduled-publishing.service";

vi.mock("../src/services/revalidation.service", () => ({
  notifyBlogRevalidation: vi.fn(),
  notifyBlogRevalidationWithRetry: vi.fn(),
  notifyPropertyRevalidation: vi.fn(),
}));

const app = createApp();
const SCHEDULER_SECRET = "s".repeat(32);

function findQuery<T>(value: T) {
  const chain = {
    sort: () => chain,
    limit: () => chain,
    lean: () => chain,
    exec: async () => value,
  };
  return chain as never;
}

function updateQuery<T>(value: T) {
  return {
    lean: () => ({
      exec: async () => value,
    }),
  } as never;
}

const dueBlog = {
  _id: new Types.ObjectId(),
  title: "Scheduled article",
  slug: "scheduled-article",
  status: "SCHEDULED",
  scheduledFor: new Date("2026-02-01T09:00:00.000Z"),
  publishedAt: undefined,
};

describe("scheduled blog publishing worker", () => {
  beforeEach(() => {
    vi.mocked(notifyBlogRevalidationWithRetry).mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("does nothing when there are no due posts", async () => {
    const findSpy = vi.spyOn(BlogModel, "find").mockReturnValue(findQuery([]));
    const updateSpy = vi.spyOn(BlogModel, "findOneAndUpdate");

    const result = await publishDueScheduledBlogs(new Date("2026-02-01T10:00:00.000Z"));

    expect(result).toEqual({
      scanned: 0,
      published: 0,
      failed: 0,
      revalidationFailures: 0,
    });
    expect(findSpy).toHaveBeenCalledWith({
      status: "SCHEDULED",
      scheduledFor: { $lte: new Date("2026-02-01T10:00:00.000Z") },
    });
    expect(updateSpy).not.toHaveBeenCalled();
    expect(notifyBlogRevalidationWithRetry).not.toHaveBeenCalled();
  });

  it("publishes due posts atomically and clears scheduledFor", async () => {
    vi.spyOn(BlogModel, "find").mockReturnValue(findQuery([dueBlog]));
    const updateSpy = vi
      .spyOn(BlogModel, "findOneAndUpdate")
      .mockReturnValue(updateQuery({ ...dueBlog, status: "PUBLISHED", scheduledFor: undefined }));

    const result = await publishDueScheduledBlogs(new Date("2026-02-01T10:00:00.000Z"));

    expect(result).toEqual({
      scanned: 1,
      published: 1,
      failed: 0,
      revalidationFailures: 0,
    });
    expect(updateSpy).toHaveBeenCalledWith(
      {
        _id: dueBlog._id,
        status: "SCHEDULED",
        scheduledFor: { $lte: new Date("2026-02-01T10:00:00.000Z") },
      },
      {
        $set: {
          status: "PUBLISHED",
          publishedAt: dueBlog.scheduledFor,
        },
        $unset: { scheduledFor: 1 },
      },
      { new: true, runValidators: true },
    );
    expect(notifyBlogRevalidationWithRetry).toHaveBeenCalledWith("scheduled-article", 3);
  });

  it("does not double-publish when a post was already claimed by another run", async () => {
    vi.spyOn(BlogModel, "find").mockReturnValue(findQuery([dueBlog]));
    vi.spyOn(BlogModel, "findOneAndUpdate").mockReturnValue(updateQuery(null));

    const result = await publishDueScheduledBlogs(new Date("2026-02-01T10:00:00.000Z"));

    expect(result).toEqual({
      scanned: 1,
      published: 0,
      failed: 0,
      revalidationFailures: 0,
    });
    expect(notifyBlogRevalidationWithRetry).not.toHaveBeenCalled();
  });

  it("is idempotent across repeated runs", async () => {
    const findSpy = vi.spyOn(BlogModel, "find");
    findSpy.mockReturnValueOnce(findQuery([dueBlog])).mockReturnValueOnce(findQuery([]));
    vi.spyOn(BlogModel, "findOneAndUpdate").mockReturnValue(
      updateQuery({ ...dueBlog, status: "PUBLISHED" }),
    );

    const first = await publishDueScheduledBlogs(new Date("2026-02-01T10:00:00.000Z"));
    const second = await publishDueScheduledBlogs(new Date("2026-02-01T10:05:00.000Z"));

    expect(first.published).toBe(1);
    expect(second.published).toBe(0);
    expect(notifyBlogRevalidationWithRetry).toHaveBeenCalledTimes(1);
  });

  it("records revalidation failures without undoing the publication", async () => {
    vi.mocked(notifyBlogRevalidationWithRetry).mockResolvedValue(false);
    vi.spyOn(BlogModel, "find").mockReturnValue(findQuery([dueBlog]));
    vi.spyOn(BlogModel, "findOneAndUpdate").mockReturnValue(
      updateQuery({ ...dueBlog, status: "PUBLISHED" }),
    );

    const result = await publishDueScheduledBlogs(new Date("2026-02-01T10:00:00.000Z"));

    expect(result).toEqual({
      scanned: 1,
      published: 1,
      failed: 0,
      revalidationFailures: 1,
    });
  });
});

describe("scheduler endpoint", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("is disabled when no scheduler secret is configured", async () => {
    const response = await request(app)
      .post("/api/v1/internal/blog/publish-scheduled")
      .set("x-scheduler-secret", SCHEDULER_SECRET);

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe("SERVICE_UNAVAILABLE");
  });

  it("rejects missing or incorrect scheduler credentials", async () => {
    vi.stubEnv("SCHEDULER_SECRET", SCHEDULER_SECRET);

    const missing = await request(app).post("/api/v1/internal/blog/publish-scheduled");
    expect(missing.status).toBe(401);
    expect(missing.body.error.code).toBe("UNAUTHORIZED");

    const incorrect = await request(app)
      .post("/api/v1/internal/blog/publish-scheduled")
      .set("x-scheduler-secret", "wrong-secret-value");
    expect(incorrect.status).toBe(401);
  });

  it("runs the scheduled publishing job with a valid secret without CSRF", async () => {
    vi.stubEnv("SCHEDULER_SECRET", SCHEDULER_SECRET);
    vi.spyOn(BlogModel, "find").mockReturnValue(findQuery([]));

    const response = await request(app)
      .post("/api/v1/internal/blog/publish-scheduled")
      .set("x-scheduler-secret", SCHEDULER_SECRET);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      scanned: 0,
      published: 0,
      failed: 0,
      revalidationFailures: 0,
    });
    expect(response.headers["cache-control"]).toBe("no-store");
  });
});
