import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getFeaturedProperties,
  getPropertiesByIds,
  getPropertyBySlug,
  listProperties,
} from "@/lib/data/repository";
import type { Property } from "@/lib/types";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function property(overrides: Partial<Property> = {}): Property {
  return {
    _id: "507f1f77bcf86cd799439011",
    slug: "kurunji-garden",
    title: "KURUNJI GARDEN",
    description: "Official plot project in Villupuram.",
    category: "residential_plot",
    listingType: "buy",
    price: 0,
    priceUnit: "total",
    location: {
      address: "Narasinganur, Villupuram",
      shortLocation: "Narasinganur, Villupuram",
      area: "Narasinganur",
      city: "Villupuram",
      district: "Villupuram",
      state: "Tamil Nadu",
      pincode: "",
    },
    specifications: {},
    amenities: [],
    nearby: [],
    images: [{ url: "/properties/kurunji-garden/property-site.jpg", alt: "Kurunji Garden", isCover: true }],
    documents: [],
    owner: { _id: "sma", name: "SMA REALESTATE AND BUILDERS" },
    approvalStatus: "pending",
    availabilityStatus: "available",
    verified: false,
    featured: true,
    views: 0,
    createdAt: "2026-11-19T00:00:00.000Z",
    updatedAt: "2026-11-19T00:00:00.000Z",
    ...overrides,
  };
}

function listPayload(items: Property[], total = items.length) {
  return {
    success: true,
    data: { items },
    pagination: { total, page: 1, limit: 9, totalPages: Math.max(1, Math.ceil(total / 9)) },
  };
}

describe("MongoDB-backed public property repository", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("loads featured official projects through the public API", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        listPayload([
          property(),
          property({ _id: "507f1f77bcf86cd799439012", slug: "kmb-garden", title: "K.M.B GARDEN" }),
        ]),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const properties = await getFeaturedProperties(4);

    expect(properties.map((item) => item.slug)).toEqual(["kurunji-garden", "kmb-garden"]);
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    expect(url).toContain("featured=true");
    expect(url).toContain("sort=relevant");
    expect(url).toContain("limit=4");
  });

  it("lists all eligible properties for /buy without a featured filter", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(listPayload([property()], 1)));
    vi.stubGlobal("fetch", fetchMock);

    const result = await listProperties({ listingType: "buy", page: 1, limit: 9 });

    expect(result).toMatchObject({ total: 1, page: 1, limit: 9, pages: 1 });
    expect(result.items[0].slug).toBe("kurunji-garden");
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    expect(url).toContain("listingType=buy");
    expect(url).not.toContain("featured=");
  });

  it("returns an accurate empty result when MongoDB has no eligible properties", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(listPayload([], 0))));

    const result = await listProperties({ listingType: "buy" });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.pages).toBe(1);
  });

  it("resolves property detail by slug from the API", async () => {
    const fetchMock = vi.fn(async (_url: string) => jsonResponse({ success: true, data: property() }));
    vi.stubGlobal("fetch", fetchMock);

    const detail = await getPropertyBySlug("kurunji-garden");

    expect(detail?.slug).toBe("kurunji-garden");
    expect(fetchMock.mock.calls[0][0]).toContain("/api/v1/public/properties/kurunji-garden");
  });

  it("resolves location groupings by property slug from the API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          listPayload([
            property(),
            property({ _id: "507f1f77bcf86cd799439012", slug: "kmb-garden", title: "K.M.B GARDEN" }),
          ]),
        ),
      ),
    );

    const properties = await getPropertiesByIds(["kmb-garden", "missing-property"]);

    expect(properties.map((item) => item.slug)).toEqual(["kmb-garden"]);
  });
});
