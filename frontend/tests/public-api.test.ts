import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPublicProperties, fetchPublicProperty } from "@/lib/public-data";
import {
  submitPublicLead,
  submitPublicSiteVisit,
} from "@/lib/public-submissions";
import type { Property } from "@/lib/types";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const property = {
  _id: "kurunji-garden",
  slug: "kurunji-garden",
  title: "KURUNJI GARDEN",
  price: 0,
  category: "residential_plot",
  listingType: "buy",
  location: { city: "Villupuram", area: "Narasinganur" },
  images: [],
  specifications: {},
} as unknown as Property;

describe("public API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("builds property list queries from repository filters", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        success: true,
        data: { items: [property] },
        pagination: { total: 1, page: 1, limit: 9, totalPages: 1 },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchPublicProperties({
      city: "Villupuram",
      categories: ["residential_plot"],
      featured: true,
      minPrice: 1000,
      page: 2,
      limit: 9,
    });

    expect(result?.items[0].slug).toBe("kurunji-garden");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit & { next?: { revalidate?: number; tags?: string[] } },
    ];
    expect(url).toContain("/api/v1/public/properties?");
    expect(url).toContain("categories=residential_plot");
    expect(url).toContain("featured=true");
    expect(url).toContain("minPrice=1000");
    expect(url).toContain("page=2");
    expect(init.next).toMatchObject({ revalidate: 300, tags: ["properties"] });
  });

  it("returns null when the backend property request fails", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ success: false }, 503));
    vi.stubGlobal("fetch", fetchMock);

    expect(await fetchPublicProperty("missing-property")).toBeNull();
    const [, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit & { next?: { tags?: string[] } },
    ];
    expect(init.next?.tags).toContain("property:missing-property");
  });

  it("fetches CSRF before submitting a public lead", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { csrfToken: "public-token" } }))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { id: "lead-1", status: "NEW" } }, 201));
    vi.stubGlobal("fetch", fetchMock);

    const saved = await submitPublicLead({
      name: "Interested Buyer",
      phone: "+91 90000 11111",
      email: "buyer@example.com",
      message: "Please share details.",
      propertySlug: "kurunji-garden",
    });

    expect(saved).toBe(true);
    const [csrfUrl] = fetchMock.mock.calls[0] as unknown as [string];
    expect(csrfUrl).toBe("/api/v1/auth/csrf");
    const [leadUrl, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(leadUrl).toBe("/api/v1/public/leads");
    expect(new Headers(init.headers).get("x-csrf-token")).toBe("public-token");
    expect(JSON.parse(String(init.body))).toMatchObject({
      customerName: "Interested Buyer",
      source: "CONTACT_FORM",
      propertySlug: "kurunji-garden",
    });
  });

  it("submits site visit details through the dedicated API", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { csrfToken: "public-token" } }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            success: true,
            data: { id: "visit-1", status: "REQUESTED", propertyId: "kurunji-garden" },
          },
          201,
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const saved = await submitPublicSiteVisit({
      name: "Interested Buyer",
      phone: "+91 90000 22222",
      email: "buyer@example.com",
      message: "Site visit request for KURUNJI GARDEN.",
      propertySlug: "kurunji-garden",
      preferredDate: "2026-12-02",
      preferredTime: "11:00",
      contactPreference: "whatsapp",
    });

    expect(saved).toMatchObject({ id: "visit-1", status: "REQUESTED" });
    const [visitUrl, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(visitUrl).toBe("/api/v1/public/site-visits");
    expect(JSON.parse(String(init.body))).toMatchObject({
      preferredDate: "2026-12-02",
      preferredTime: "11:00",
      contactPreference: "whatsapp",
    });
    expect(JSON.parse(String(init.body))).not.toHaveProperty("enquirySource");
  });

  it("fails closed when CSRF initialization fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ success: false }, 500)));

    expect(await submitPublicLead({ name: "Buyer", phone: "+91 90000 33333" })).toBe(false);
  });
});
