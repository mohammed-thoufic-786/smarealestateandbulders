import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateMetadata as contactMetadata } from "@/app/(site)/contact/page";
import { generateMetadata as locationMetadata } from "@/app/(site)/locations/[slug]/page";
import { generateMetadata as propertyTypeMetadata } from "@/app/(site)/buy/type/[slug]/page";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { SERVICE_LOCATIONS } from "@/lib/data/locations";
import { PROPERTY_TYPE_PAGES } from "@/lib/data/property-types";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/schema";
import { propertyDtcpLine, propertyMetaImageAlt } from "@/lib/property-approval";
import { pageMetadata, propertyDescription, propertyTitle } from "@/lib/seo";
import type { Property } from "@/lib/types";

const BASE_URL = "https://www.smarealestates.com";
function titleText(title: unknown): string {
  if (typeof title === "string") return title;
  if (title && typeof title === "object" && "absolute" in title) return String(title.absolute);
  if (title && typeof title === "object" && "default" in title) return String(title.default);
  return "";
}
const STATIC_PATHS = [
  "/",
  "/buy",
  "/locations",
  "/blog",
  "/about",
  "/contact",
  "/faq",
  "/privacy",
  "/terms",
] as const;
const OTHER_OFFICIAL_PROPERTY_SLUGS = ["prestige-garden", "sma-garden", "kmb-garden"] as const;
const OFFICIAL_PROPERTY_SLUGS = [...OTHER_OFFICIAL_PROPERTY_SLUGS, "kurunji-garden"] as const;
const PROPERTY_UPDATED_AT = {
  "prestige-garden": "2026-01-01T00:00:00.000Z",
  "sma-garden": "2026-01-02T00:00:00.000Z",
  "kmb-garden": "2026-01-03T00:00:00.000Z",
  "kurunji-garden": "2026-01-04T00:00:00.000Z",
} as const;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function sitemapProperty(slug: string, updatedAt: string): Property {
  return {
    _id: slug,
    slug,
    title: slug,
    description: `Official SMA property fixture for ${slug}.`,
    category: "residential_plot",
    listingType: "buy",
    price: 0,
    priceUnit: "total",
    location: {
      address: "Villupuram, Tamil Nadu",
      shortLocation: "Villupuram, Tamil Nadu",
      area: "Villupuram",
      city: "Villupuram",
      district: "Villupuram",
      state: "Tamil Nadu",
      pincode: "",
    },
    specifications: {},
    amenities: [],
    nearby: [],
    images: [],
    documents: [],
    owner: { _id: "sma", name: "SMA REALESTATE AND BUILDERS" },
    approvalStatus: "pending",
    availabilityStatus: "available",
    verified: false,
    featured: true,
    views: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt,
  };
}

const SITEMAP_PROPERTIES = OFFICIAL_PROPERTY_SLUGS.map((slug) =>
  sitemapProperty(slug, PROPERTY_UPDATED_AT[slug]),
);

const SITEMAP_BLOG = {
  id: "blog-1",
  title: "A published guide",
  slug: "published-guide",
  summary: "A published article used to verify sitemap inclusion.",
  content: "This fixture content is long enough to represent a published article body.",
  author: "SMA REALESTATE AND BUILDERS",
  category: "Buying guides",
  tags: ["plots"],
  publishedAt: "2026-01-05T00:00:00.000Z",
  updatedAt: "2026-01-06T00:00:00.000Z",
  readingMinutes: 1,
  internalLinks: [],
  externalLinks: [],
};

function sitemapFetch(url: string): Response {
  const parsed = new URL(url);
  if (parsed.pathname === "/api/v1/public/blog") {
    return jsonResponse({
      success: true,
      data: { items: [SITEMAP_BLOG] },
      pagination: { total: 1, page: 1, limit: 48, totalPages: 1 },
    });
  }
  if (parsed.pathname !== "/api/v1/public/properties") {
    return jsonResponse({ success: false }, 404);
  }

  const category = parsed.searchParams.get("category");
  const items = category && category !== "residential_plot" ? [] : SITEMAP_PROPERTIES;
  const page = Number(parsed.searchParams.get("page") ?? 1);
  const limit = Number(parsed.searchParams.get("limit") ?? String(items.length || 9));

  return jsonResponse({
    success: true,
    data: { items },
    pagination: {
      total: items.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(items.length / limit)),
    },
  });
}

describe("robots.txt metadata", () => {
  it("uses only supported directives", () => {
    expect(robots()).toEqual({
      rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
      sitemap: `${BASE_URL}/sitemap.xml`,
    });
  });
});

describe("sitemap metadata", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => sitemapFetch(url)));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("includes only canonical, published and indexable routes", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);
    const paths = new Set(urls.map((url) => new URL(url).pathname));
    const expectedPaths = new Set([
      ...STATIC_PATHS,
      ...SERVICE_LOCATIONS.map((location) => `/locations/${location.slug}`),
      ...PROPERTY_TYPE_PAGES.map((type) => `/buy/type/${type.slug}`),
      ...OFFICIAL_PROPERTY_SLUGS.map((slug) => `/property/${slug}`),
      `/blog/${SITEMAP_BLOG.slug}`,
    ]);

    expect(new Set(urls).size).toBe(urls.length);
    expect(paths).toEqual(expectedPaths);
    expect(urls).not.toContain(`${BASE_URL}/admin`);
    expect(urls).not.toContain(`${BASE_URL}/admin/properties`);
    expect(urls).not.toContain(`${BASE_URL}/api/v1/public/properties`);
    expect(urls.every((url) => !url.startsWith("https://smarealestates.com/"))).toBe(true);
    expect(urls.every((url) => url.startsWith(`${BASE_URL}/`) || url === BASE_URL)).toBe(true);
    expect(
      entries.every(
        (entry) => !("changeFrequency" in entry) && !("priority" in entry),
      ),
    ).toBe(true);
  });

  it("does not invent last-modified dates for static pages", async () => {
    const entries = await sitemap();

    for (const path of STATIC_PATHS) {
      const entry = entries.find((item) => item.url === `${BASE_URL}${path}`);
      expect(entry).toBeDefined();
      expect(entry).not.toHaveProperty("lastModified");
    }
  });

  it("uses actual property update timestamps for property-backed routes", async () => {
    const entries = await sitemap();
    const findEntry = (path: string) =>
      entries.find((entry) => entry.url === `${BASE_URL}${path}`);

    for (const slug of OFFICIAL_PROPERTY_SLUGS) {
      expect(findEntry(`/property/${slug}`)?.lastModified).toEqual(
        new Date(PROPERTY_UPDATED_AT[slug]),
      );
    }

    expect(findEntry("/locations/salem")?.lastModified).toEqual(
      new Date(PROPERTY_UPDATED_AT["kmb-garden"]),
    );
    expect(findEntry("/locations/villupuram")?.lastModified).toEqual(
      new Date(PROPERTY_UPDATED_AT["kurunji-garden"]),
    );
    expect(findEntry("/locations/ulundurpet")).not.toHaveProperty("lastModified");
    expect(findEntry("/buy/type/residential-plot")?.lastModified).toEqual(
      new Date(PROPERTY_UPDATED_AT["kurunji-garden"]),
    );
    expect(findEntry("/buy/type/villa")).not.toHaveProperty("lastModified");
  });

  it("includes published blog articles with their update timestamps", async () => {
    const entries = await sitemap();
    const entry = entries.find(
      (item) => item.url === `${BASE_URL}/blog/${SITEMAP_BLOG.slug}`,
    );

    expect(entry?.lastModified).toEqual(new Date(SITEMAP_BLOG.updatedAt));
  });
});

describe("page metadata", () => {
  it("adds a self-referencing canonical and branded social title", () => {
    const metadata = pageMetadata({
      title: "Contact Us",
      description: "Contact SMA.",
      path: "/contact",
    });

    expect(metadata.alternates).toEqual({ canonical: `${BASE_URL}/contact` });
    expect(metadata.openGraph).toMatchObject({
      url: `${BASE_URL}/contact`,
      title: "Contact Us | SMA REALESTATE AND BUILDERS",
    });
    expect(metadata.twitter).toMatchObject({ title: "Contact Us | SMA REALESTATE AND BUILDERS" });
  });

  it("marks the contact page as indexable with an exact www canonical", () => {
    const metadata = contactMetadata();

    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.alternates).toEqual({ canonical: `${BASE_URL}/contact` });
    expect(String(metadata.description)).toContain("Villupuram");
  });

  it("removes canonical and social tags when explicitly disabled", () => {
    const metadata = pageMetadata({
      title: "Page not found",
      description: "Not available.",
      path: "/missing",
      canonical: null,
      robots: { index: false, follow: false },
    });

    expect(metadata.alternates).toEqual({ canonical: null });
    expect(metadata.openGraph).toBeNull();
    expect(metadata.twitter).toBeNull();
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});

describe("public SEO landing page metadata", () => {
  it("marks configured location pages indexable with canonical metadata", async () => {
    const metadata = await locationMetadata({ params: Promise.resolve({ slug: "ulundurpet" }) });

    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.alternates).toEqual({ canonical: `${BASE_URL}/locations/ulundurpet` });
    expect(titleText(metadata.title)).toBe("Property in Ulundurpet");
    expect(metadata.openGraph).toMatchObject({
      title: "Property in Ulundurpet | SMA REALESTATE AND BUILDERS",
    });
    expect(String(metadata.description)).toContain("Ulundurpet");
  });

  it("marks configured property type pages indexable with canonical metadata", async () => {
    const metadata = await propertyTypeMetadata({ params: Promise.resolve({ slug: "villa" }) });

    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.alternates).toEqual({ canonical: `${BASE_URL}/buy/type/villa` });
    expect(String(metadata.title)).toContain("Villa");
    expect(String(metadata.description)).toMatch(/villa/i);
  });

  it("uses unique source content for each configured landing page", () => {
    expect(new Set(SERVICE_LOCATIONS.map((location) => location.slug)).size).toBe(SERVICE_LOCATIONS.length);
    expect(new Set(SERVICE_LOCATIONS.map((location) => location.intro)).size).toBe(SERVICE_LOCATIONS.length);
    expect(new Set(PROPERTY_TYPE_PAGES.map((type) => type.slug)).size).toBe(PROPERTY_TYPE_PAGES.length);
    expect(new Set(PROPERTY_TYPE_PAGES.map((type) => type.intro)).size).toBe(PROPERTY_TYPE_PAGES.length);
  });
});

describe("property approval SEO", () => {
  function approvalProperty(overrides: Partial<Property> = {}): Property {
    return {
      ...sitemapProperty("kurunji-garden", PROPERTY_UPDATED_AT["kurunji-garden"]),
      approvalNotes: "DTCP No. 223/2024, as printed in the original brochure.",
      dtcpNumber: "223/2024",
      documents: [
        {
          label: "DTCP No. 223/2024 (as printed in the brochure)",
          url: "/properties/kurunji-garden/brochure.pdf",
          verified: false,
        },
      ],
      ...overrides,
    };
  }

  it("attributes an unverified DTCP number to the brochure", () => {
    const property = approvalProperty();
    const description = propertyDescription(property);

    expect(description).toContain("The brochure states DTCP No. 223/2024");
    expect(description).not.toContain("DTCP-approved");
    expect(description.toLowerCase()).not.toContain("verified");
    expect(propertyDtcpLine(property)).toBe("The brochure states DTCP No. 223/2024");
    expect(
      propertyMetaImageAlt(
        property,
        "Aerial view of DTCP-approved plots",
        "KURUNJI GARDEN, Narasinganur",
      ),
    ).toBe("KURUNJI GARDEN, Narasinganur");
  });

  it("allows DTCP approval wording when an approval document is verified", () => {
    const property = approvalProperty({
      documents: [
        {
          label: "DTCP approval letter",
          url: "/properties/kurunji-garden/dtcp.pdf",
          verified: true,
        },
      ],
    });
    const description = propertyDescription(property);

    expect(description).toContain("DTCP-approved plots (No. 223/2024)");
    expect(description).not.toContain("The brochure shows");
    expect(
      propertyMetaImageAlt(
        property,
        "Aerial view of DTCP-approved plots",
        "KURUNJI GARDEN, Narasinganur",
      ),
    ).toBe("Aerial view of DTCP-approved plots");
  });

  it("does not claim approval when no DTCP number is recorded", () => {
    const property = approvalProperty({
      title: "Kurunji Garden",
      dtcpNumber: undefined,
      approvalNotes: "DTCP approved in the brochure.",
    });
    const description = propertyDescription(property);
    const title = propertyTitle(property);

    expect(title).not.toMatch(/DTCP/i);
    expect(description).toContain("Kurunji Garden in Villupuram");
    expect(description).not.toMatch(/DTCP[- ]?approved/i);
    expect(description).not.toMatch(/\bDTCP\b/i);
  });
});

describe("structured data identifiers", () => {
  it("uses page-specific breadcrumb and FAQ identifiers", () => {
    expect(breadcrumbJsonLd([{ label: "FAQ" }], "/faq")["@id"]).toBe(
      `${BASE_URL}/faq#breadcrumb`,
    );
    expect(faqJsonLd([], "/faq")["@id"]).toBe(`${BASE_URL}/faq#faq`);
    expect(faqJsonLd([], "/locations/salem")["@id"]).toBe(
      `${BASE_URL}/locations/salem#faq`,
    );
  });
});
