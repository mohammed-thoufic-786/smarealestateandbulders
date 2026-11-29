import { afterEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.hoisted(() => vi.fn());

vi.mock("next/cache", () => ({ revalidateTag }));

import { POST } from "@/app/api/internal/revalidate/route";

function revalidationRequest(secret?: string, slug?: string): Request {
  return new Request("http://localhost/api/internal/revalidate", {
    method: "POST",
    headers: secret ? { "x-revalidation-secret": secret } : {},
    body: JSON.stringify({ slug }),
  });
}

describe("property cache revalidation route", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("rejects requests without the shared secret", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "a-long-enough-revalidation-secret");

    const response = await POST(revalidationRequest("wrong-secret", "kurunji-garden"));

    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("revalidates the property collection and slug tags", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "a-long-enough-revalidation-secret");

    const response = await POST(
      revalidationRequest("a-long-enough-revalidation-secret", "kurunji-garden"),
    );

    expect(response.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith("properties", "max");
    expect(revalidateTag).toHaveBeenCalledWith("property:kurunji-garden", "max");
  });
});
