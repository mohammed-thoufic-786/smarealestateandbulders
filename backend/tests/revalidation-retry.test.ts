import { afterEach, describe, expect, it, vi } from "vitest";
import { notifyBlogRevalidationWithRetry } from "../src/services/revalidation.service";

const SECRET = "r".repeat(32);

describe("blog revalidation retries", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("retries a failed revalidation and succeeds", async () => {
    vi.stubEnv("REVALIDATE_URL", "https://frontend.example");
    vi.stubEnv("REVALIDATE_SECRET", SECRET);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("unavailable", { status: 503 }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(notifyBlogRevalidationWithRetry("scheduled-article", 3, 0)).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("reports failure after exhausting retries", async () => {
    vi.stubEnv("REVALIDATE_URL", "https://frontend.example");
    vi.stubEnv("REVALIDATE_SECRET", SECRET);
    const fetchMock = vi.fn().mockResolvedValue(new Response("unavailable", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(notifyBlogRevalidationWithRetry("scheduled-article", 3, 0)).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("treats unconfigured revalidation as non-blocking", async () => {
    vi.stubEnv("REVALIDATE_URL", "");
    vi.stubEnv("REVALIDATE_SECRET", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(notifyBlogRevalidationWithRetry("scheduled-article", 3, 0)).resolves.toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
