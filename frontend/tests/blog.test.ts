import { afterEach, describe, expect, it, vi } from "vitest";
import {
  blogPath,
  blogCitationUrls,
  estimateReadingMinutes,
  extractHeadings,
  isAllowedBlogImageUrl,
  trustedExternalLinks,
  trustedInternalLinks,
} from "@/lib/blog";
import { blogMetadata, blogTitle, trimAtWordBoundary } from "@/lib/seo";
import { blogPostingJsonLd } from "@/lib/schema";
import { fetchPublicBlog, fetchPublicBlogs } from "@/lib/public-data";
import { SITE } from "@/lib/site";
import type { BlogPost } from "@/lib/types";

function blogFixture(overrides: Partial<BlogPost> = {}): BlogPost {
  return {
    id: "blog-1",
    title: "How to verify plots before you buy",
    slug: "verify-plots-before-buying",
    summary:
      "A practical checklist for checking approvals, layout plans and documents before paying a plot advance.",
    content:
      "## Check the approvals\n\nAsk for the DTCP approval number and verify it against the layout plan.\n\n## Review the documents\n\n- Parent documents\n- Layout approval\n- Encumbrance certificate\n\n### Ask questions\n\nVisit the site and confirm the access road.",
    coverImage: {
      url: "/uploads/plot-guide.jpg",
      alt: "Layout plan of a residential plot development",
    },
    author: SITE.name,
    category: "Buying guides",
    tags: ["plots", "documents"],
    seoTitle: "Plot verification checklist",
    metaDescription:
      "Use this plot verification checklist to review approvals, documents and access before buying.",
    publishedAt: "2026-01-10T00:00:00.000Z",
    updatedAt: "2026-01-12T00:00:00.000Z",
    readingMinutes: 3,
    internalLinks: [
      {
        sourcePage: "/blog/verify-plots-before-buying",
        targetUrl: "/property/kurunji-garden",
        anchorText: "Kurunji Garden",
        reason: "Example official project",
        status: "APPLIED",
      },
    ],
    externalLinks: [
      {
        url: "https://example.gov.in/approvals",
        siteName: "Example authority",
        anchorText: "approval guidance",
        purpose: "Reference",
        trusted: true,
        status: "VERIFIED",
      },
    ],
    ...overrides,
  };
}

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

describe("blog markdown helpers", () => {
  it("extracts level 2 and 3 headings with stable ids", () => {
    const headings = extractHeadings(
      "## Check the approvals\n\nText\n\n### Ask questions\n\n## Check the approvals",
    );

    expect(headings).toEqual([
      { id: "check-the-approvals", text: "Check the approvals", level: 2 },
      { id: "ask-questions", text: "Ask questions", level: 3 },
      { id: "check-the-approvals-2", text: "Check the approvals", level: 2 },
    ]);
  });

  it("estimates reading time and builds blog paths", () => {
    const words = Array.from({ length: 450 }, () => "word").join(" ");

    expect(estimateReadingMinutes(words)).toBe(3);
    expect(estimateReadingMinutes("")).toBe(1);
    expect(blogPath("verify-plots-before-buying")).toBe("/blog/verify-plots-before-buying");
  });
});

describe("blog metadata", () => {
  it("uses article Open Graph fields and the branded title", () => {
    const blog = blogFixture();
    const metadata = blogMetadata(blog);
    const openGraph = metadata.openGraph as {
      type?: string;
      title?: string;
      url?: string;
      publishedTime?: string;
      modifiedTime?: string;
      authors?: string[];
    };

    expect(metadata.alternates).toEqual({
      canonical: `${SITE.url}/blog/verify-plots-before-buying`,
    });
    expect(metadata.title).toBe("Plot verification checklist");
    expect(metadata.keywords).toEqual(["plots", "documents"]);
    expect(metadata.twitter).toMatchObject({
      title: "Plot verification checklist | SMA REALESTATE AND BUILDERS",
    });
    expect(openGraph).toMatchObject({
      type: "article",
      url: `${SITE.url}/blog/verify-plots-before-buying`,
      publishedTime: "2026-01-10T00:00:00.000Z",
      modifiedTime: "2026-01-12T00:00:00.000Z",
      authors: [SITE.name],
      title: "Plot verification checklist | SMA REALESTATE AND BUILDERS",
    });
  });

  it("falls back to the article summary and title when SEO fields are absent", () => {
    const blog = blogFixture({ seoTitle: undefined, metaDescription: undefined });

    expect(blogTitle(blog)).toBe("How to verify plots before you buy");
    expect(blogMetadata(blog).description).toBe(trimAtWordBoundary(blog.summary, 158));
  });
});

describe("blog JSON-LD", () => {
  it("describes a house-authored BlogPosting with publisher details", () => {
    const jsonLd = blogPostingJsonLd(blogFixture());

    expect(jsonLd["@type"]).toBe("BlogPosting");
    expect(jsonLd.headline).toBe("How to verify plots before you buy");
    expect(jsonLd.datePublished).toBe("2026-01-10T00:00:00.000Z");
    expect(jsonLd.dateModified).toBe("2026-01-12T00:00:00.000Z");
    expect(jsonLd.author).toMatchObject({ "@type": "Organization", name: SITE.name });
    expect(jsonLd.publisher).toMatchObject({
      "@type": "Organization",
      name: SITE.name,
      "@id": `${SITE.url}#organization`,
    });
    expect(jsonLd.keywords).toBe("plots, documents");
  });

  it("cites only applied or verified links and excludes self-links", () => {
    const blog = blogFixture({
      internalLinks: [
        {
          sourcePage: "/blog/verify-plots-before-buying",
          targetUrl: "/property/kurunji-garden",
          anchorText: "Kurunji Garden",
          status: "APPLIED",
        },
        {
          targetUrl: "/blog/verify-plots-before-buying",
          anchorText: "This article",
          status: "VERIFIED",
        },
        {
          targetUrl: "/buy",
          anchorText: "Buy plots",
          status: "SUGGESTED",
        },
        {
          targetUrl: "/locations/salem",
          anchorText: "Salem",
          status: "PLANNED",
        },
        {
          targetUrl: "//unexpected.example",
          anchorText: "Unexpected",
          status: "APPLIED",
        },
      ],
      externalLinks: [
        {
          url: "https://example.gov.in/approvals",
          anchorText: "Approval guidance",
          trusted: true,
          status: "VERIFIED",
        },
        {
          url: "https://unverified.example",
          anchorText: "Unverified",
          trusted: false,
          status: "SUGGESTED",
        },
        {
          url: "javascript:alert(1)",
          anchorText: "Unsafe",
          trusted: true,
          status: "APPLIED",
        },
      ],
    });

    expect(trustedInternalLinks(blog, blogPath(blog.slug))).toHaveLength(1);
    expect(trustedExternalLinks(blog)).toHaveLength(1);
    expect(blogCitationUrls(blog)).toEqual([
      "/property/kurunji-garden",
      "https://example.gov.in/approvals",
    ]);
    expect(blogPostingJsonLd(blog).citation).toEqual([
      `${SITE.url}/property/kurunji-garden`,
      "https://example.gov.in/approvals",
    ]);
  });
});

describe("blog cover image URLs", () => {
  it("allows site-relative paths and Cloudinary HTTPS URLs", () => {
    expect(isAllowedBlogImageUrl("/uploads/plot-guide.jpg")).toBe(true);
    expect(
      isAllowedBlogImageUrl("https://res.cloudinary.com/demo/image/upload/v1/plot-guide.jpg"),
    ).toBe(true);
  });

  it.each([
    "https://images.example.com/cover.jpg",
    "http://res.cloudinary.com/demo/image/upload/v1/plot-guide.jpg",
    "//images.example.com/cover.jpg",
    "javascript:alert(1)",
    "not a url",
  ])("rejects unsafe cover URL %s", (url) => {
    expect(isAllowedBlogImageUrl(url)).toBe(false);
  });
});

describe("public blog data", () => {
  it("requests tag-aware blog endpoints and maps pagination", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        success: true,
        data: { items: [blogFixture()] },
        pagination: { total: 1, page: 1, limit: 12, totalPages: 1 },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchPublicBlogs({ category: "Buying guides", page: 1 });

    expect(result).toMatchObject({ total: 1, page: 1, limit: 12, pages: 1 });
    expect(result?.items[0]?.slug).toBe("verify-plots-before-buying");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      { next?: { tags?: string[] } },
    ];
    expect(url).toContain("/api/v1/public/blog?");
    expect(url).toContain("category=Buying+guides");
    expect(init.next?.tags).toEqual(["blogs"]);
  });

  it("returns null when the blog API is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ success: false }, 503)));

    await expect(fetchPublicBlogs()).resolves.toBeNull();
    await expect(fetchPublicBlog("missing")).resolves.toBeNull();
  });
});
