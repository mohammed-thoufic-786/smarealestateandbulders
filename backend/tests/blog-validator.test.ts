import { describe, expect, it } from "vitest";
import { createBlogSchema } from "../src/validators/blog.validator";

const base = {
  title: "How to verify plots before buying",
  summary:
    "A practical checklist for checking approvals, layout plans and documents before paying a plot advance.",
  content:
    "## Check the approvals\n\nAsk for the DTCP approval number and verify it against the layout plan before paying any advance.",
  author: "SMA REALESTATE AND BUILDERS",
  category: "Buying guides",
  focusKeyword: "plot verification",
  status: "DRAFT",
};

function withCover(url: string) {
  return { ...base, coverImage: { url, alt: "Plot layout" } };
}

describe("blog cover image validation", () => {
  it("accepts safe relative paths", () => {
    expect(createBlogSchema.safeParse(withCover("/uploads/plot-guide.jpg")).success).toBe(true);
  });

  it("accepts Cloudinary HTTPS URLs", () => {
    expect(
      createBlogSchema.safeParse(
        withCover("https://res.cloudinary.com/demo/image/upload/v1/plot-guide.jpg"),
      ).success,
    ).toBe(true);
  });

  it.each([
    "https://images.example.com/cover.jpg",
    "http://res.cloudinary.com/demo/image/upload/v1/plot-guide.jpg",
    "//images.example.com/cover.jpg",
    "javascript:alert(1)",
    "not a url",
  ])("rejects unsafe cover URL %s", (url) => {
    expect(createBlogSchema.safeParse(withCover(url)).success).toBe(false);
  });

  it("rejects protocol-relative internal links", () => {
    const result = createBlogSchema.safeParse({
      ...base,
      internalLinks: [{ targetUrl: "//images.example.com/page", anchorText: "Page" }],
    });
    expect(result.success).toBe(false);
  });
});
