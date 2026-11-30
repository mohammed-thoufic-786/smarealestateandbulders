import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateMetadata as contactMetadata } from "@/app/(site)/contact/page";
import { generateMetadata as locationMetadata } from "@/app/(site)/locations/[slug]/page";
import { generateMetadata as propertyTypeMetadata } from "@/app/(site)/buy/type/[slug]/page";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { SERVICE_LOCATIONS } from "@/lib/data/locations";
import { PROPERTY_TYPE_PAGES } from "@/lib/data/property-types";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";
import type { Property } from "@/lib/types";

const BASE_URL = "https://www.smarealestates.com";
const OTHER_OFFICIAL_PROPERTY_SLUGS = ["prestige-garden", "sma-garden", "kmb-garden"] as const;
const OFFICIAL_PROPERTY_SLUGS = [...OTHER_OFFICIAL_PROPERTY_SLUGS, "kurunji-garden"] as const;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function sitemapProperty(slug: string): Property {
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
    owner: { _id: "sma", name: "SMA Real Estate & Builders" },
    approvalStatus: "approved",
    availabilityStatus: "available",
    verified: true,
    featured: true,
    views: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

const SITEMAP_PROPERTIES = OFFICIAL_PROPERTY_SLUGS.map(sitemapProperty);

function sitemapFetch(url: string): Response {
  const parsed = new URL(url);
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

    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain(`${BASE_URL}/`);
    expect(urls).toContain(`${BASE_URL}/property/kurunji-garden`);
    for (const slug of OTHER_OFFICIAL_PROPERTY_SLUGS) {
      expect(urls).toContain(`${BASE_URL}/property/${slug}`);
    }
    for (const location of SERVICE_LOCATIONS) {
      expect(urls).toContain(`${BASE_URL}/locations/${location.slug}`);
    }
    for (const type of PROPERTY_TYPE_PAGES) {
      expect(urls).toContain(`${BASE_URL}/buy/type/${type.slug}`);
    }
    expect(urls).not.toContain(`${BASE_URL}/admin`);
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
    const staticPaths = [
      "/",
      "/buy",
      "/locations",
      "/about",
      "/contact",
      "/faq",
      "/privacy",
      "/terms",
    ];
    for (const path of staticPaths) {
      const entry = entries.find((item) => item.url === `${BASE_URL}${path}`);
      expect(entry).toBeDefined();
      expect(entry).not.toHaveProperty("lastModified");
    }
  });
});

describe("page metadata", () => {
  it("adds a self-referencing canonical and branded social title", () => {
    const metadata = pageMetadata({
      title: "Contact Us",
      description: "Contact SMA.",
      path: "/contact",
    });

    expect(metadata.alternates).toEqual({ canonical: "/contact" });
    expect(metadata.openGraph).toMatchObject({
      url: "/contact",
      title: "Contact Us | SMA Real Estate",
    });
    expect(metadata.twitter).toMatchObject({ title: "Contact Us | SMA Real Estate" });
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
    expect(String(metadata.title)).toContain("Ulundurpet");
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
