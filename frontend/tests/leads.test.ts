import { afterEach, describe, expect, it, vi } from "vitest";
import {
  submitPublicLead,
  submitPublicSiteVisit,
} from "@/lib/public-submissions";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("MongoDB-backed public submissions", () => {
  it("persists a contact lead through the Express API", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { csrfToken: "public-token" } }))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { id: "lead-1", status: "NEW" } }, 201));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      submitPublicLead({
        name: "Verification Buyer",
        phone: "+91 90000 11111",
        email: "verify@example.com",
        message: "Interested in plot availability",
        source: "CONTACT_FORM",
      }),
    ).resolves.toBe(true);

    const [url] = fetchMock.mock.calls[1] as unknown as [string];
    expect(url).toBe("/api/v1/public/leads");
  });

  it("persists a site visit through the Express API", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { csrfToken: "public-token" } }))
      .mockResolvedValueOnce(
        jsonResponse({ success: true, data: { id: "visit-1", status: "REQUESTED" } }, 201),
      );
    vi.stubGlobal("fetch", fetchMock);

    const saved = await submitPublicSiteVisit({
      name: "Verification Buyer",
      phone: "+91 90000 22222",
      email: "verify@example.com",
      propertySlug: "kurunji-garden",
      preferredDate: "2026-12-02",
      preferredTime: "11:00",
      contactPreference: "whatsapp",
    });

    expect(saved).toMatchObject({ id: "visit-1", status: "REQUESTED" });
    const [url] = fetchMock.mock.calls[1] as unknown as [string];
    expect(url).toBe("/api/v1/public/site-visits");
  });
});
