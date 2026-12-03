import { expect, test, type Page } from "@playwright/test";

const viewports = [320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1366, 1440, 1920];

const adminRoutes = [
  "/admin",
  "/admin/properties",
  "/admin/properties/new",
  "/admin/properties/property-1",
  "/admin/leads",
  "/admin/leads/lead-1",
  "/admin/enquiries",
  "/admin/enquiries/enquiry-1",
  "/admin/uploads",
  "/admin/blog",
  "/admin/blog/new",
  "/admin/blog/blog-1",
];

const longTitle = "Kurunji Garden Official Brochure Listing With An Exceptionally Long Title For Responsive Testing";
const longEmail = "verylongcustomer.email.address.for.responsive.testing@example.com";
const longPublicId = "sma-real-estates/properties/very-long-cloudinary-public-id-for-responsive-testing";

const adminUser = {
  id: "admin-1",
  name: "Responsive Test Administrator",
  email: "admin@example.com",
  role: "SUPER_ADMIN",
};

const propertyRecord = {
  id: "property-1",
  title: longTitle,
  slug: "kurunji-garden",
  city: "Kallakurichi",
  publicationStatus: "PUBLISHED",
  price: 0,
  updatedAt: "2026-01-15T10:30:00.000Z",
  propertyType: "PLOT",
  listingType: "SALE",
  priceUnit: "TOTAL",
  location: "Kurunji Garden, Tamil Nadu",
  state: "Tamil Nadu",
  address: "Official brochure address for responsive verification",
  areaUnit: "SQFT",
  amenities: ["Gated layout", "Approved plots"],
  propertyStatus: "AVAILABLE",
  featured: false,
  images: [],
};

const leadRecord = {
  id: "lead-1",
  customerName: "Customer With An Exceptionally Long Name For Responsive Testing",
  phone: "+91 90000 11111",
  email: longEmail,
  source: "website_enquiry",
  status: "NEW",
  priority: "HIGH",
  createdAt: "2026-01-15T10:30:00.000Z",
  message: longTitle,
  notes: [{ text: longTitle, createdAt: "2026-01-16T10:30:00.000Z" }],
  nextFollowUp: "2026-02-01T10:30:00.000Z",
};

const enquiryRecord = {
  id: "enquiry-1",
  customerName: "Customer With An Exceptionally Long Name For Responsive Testing",
  phone: "+91 90000 11111",
  email: longEmail,
  propertyTitle: longTitle,
  enquiryStatus: "NEW",
  enquirySource: "website_enquiry",
  createdAt: "2026-01-15T10:30:00.000Z",
  message: longTitle,
  internalNotes: longTitle,
  followUpDate: "2026-02-01T10:30:00.000Z",
  history: [{ status: "NEW", note: longTitle, createdAt: "2026-01-15T10:30:00.000Z" }],
};

const blogRecord = {
  id: "blog-1",
  title: "Kurunji Garden Buying Guide With An Exceptionally Long Title For Responsive Testing",
  slug: "kurunji-garden-buying-guide",
  summary: "A practical guide to choosing a plotted development in Tamil Nadu.",
  content: "# Buying guide\n\nA short article used by the responsive test suite.",
  author: "SMA REALESTATE AND BUILDERS",
  category: "Buying guides",
  tags: ["plots", "kurunji garden"],
  focusKeyword: "plotted development",
  secondaryKeywords: ["gated community"],
  seoTitle: "Kurunji Garden Buying Guide",
  metaDescription: "A practical guide to choosing a plotted development.",
  canonicalUrl: "",
  ogTitle: "",
  ogDescription: "",
  status: "DRAFT",
  frequency: "WEEKLY",
  scheduledFor: null,
  publishedAt: null,
  createdAt: "2026-01-15T10:30:00.000Z",
  updatedAt: "2026-01-15T10:30:00.000Z",
  cover: { url: "", alt: "", publicId: "" },
  internalLinks: [],
  inboundLinks: [],
  externalLinks: [],
};

const uploadRecord = {
  public_id: longPublicId,
  secure_url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
  width: 1200,
  height: 800,
  bytes: 245760,
  createdAt: "2026-01-15T10:30:00.000Z",
};

async function mockAdminApi(page: Page, authenticated: { value: boolean }) {
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

    if (path === "/api/v1/auth/me") {
      return authenticated.value
        ? json({ success: true, data: { admin: adminUser } })
        : json({ success: false, error: { code: "UNAUTHORIZED", message: "Not signed in" } }, 401);
    }

    if (path.startsWith("/api/v1/admin/properties")) {
      if (path !== "/api/v1/admin/properties") return json({ success: true, data: propertyRecord });
      return json({
        success: true,
        data: { items: [propertyRecord] },
        pagination: { total: 1, page: 1, limit: 50, totalPages: 1 },
      });
    }

    if (path.startsWith("/api/v1/admin/leads")) {
      if (path !== "/api/v1/admin/leads") return json({ success: true, data: leadRecord });
      return json({
        success: true,
        data: { items: [leadRecord] },
        pagination: { total: 1, page: 1, limit: 50, totalPages: 1 },
      });
    }

    if (path.startsWith("/api/v1/admin/enquiries")) {
      if (path !== "/api/v1/admin/enquiries") return json({ success: true, data: enquiryRecord });
      return json({
        success: true,
        data: { items: [enquiryRecord] },
        pagination: { total: 1, page: 1, limit: 50, totalPages: 1 },
      });
    }

    if (path.startsWith("/api/v1/admin/uploads")) {
      return json({ success: true, data: { items: [uploadRecord], nextCursor: "" } });
    }

    if (path.startsWith("/api/v1/admin/blog")) {
      if (path !== "/api/v1/admin/blog") return json({ success: true, data: blogRecord });
      return json({
        success: true,
        data: { items: [blogRecord] },
        pagination: { total: 1, page: 1, limit: 100, totalPages: 1 },
      });
    }

    if (path === "/api/v1/admin/dashboard") {
      return json({
        success: true,
        data: {
          properties: { total: 1, published: 1, draft: 0, archived: 0 },
          enquiries: { total: 1, new: 1 },
          leads: { total: 1, new: 1 },
          recentActivity: [{ action: "UPDATED", targetType: "PROPERTY", createdAt: "2026-01-15T10:30:00.000Z" }],
        },
      });
    }

    return json({ success: true, data: { items: [] } });
  });
}

async function expectNoHorizontalOverflow(page: Page) {
  const result = await page.evaluate(() => {
    const offenders = Array.from(document.querySelectorAll("body *"))
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && (rect.right > window.innerWidth + 1 || rect.left < -1);
      })
      .slice(0, 8)
      .map((element) => `${element.tagName.toLowerCase()}.${element.className}`);

    return {
      innerWidth: window.innerWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      offenders,
    };
  });

  expect(result.scrollWidth).toBeLessThanOrEqual(result.clientWidth + 1);
  expect(result.offenders).toEqual([]);
}

for (const width of viewports) {
  test(`admin pages fit without horizontal overflow at ${width}px`, async ({ page }) => {
    test.setTimeout(90_000);
    const authenticated = { value: false };
    await mockAdminApi(page, authenticated);
    await page.setViewportSize({ width, height: 900 });

    await page.goto("/admin/login");
    await expect(page.getByRole("heading", { name: "Admin sign in" })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    authenticated.value = true;

    for (const route of adminRoutes) {
      await page.goto(route);
      await expect(page.locator("h1").first()).toBeVisible();
      await page.waitForTimeout(250);
      await expectNoHorizontalOverflow(page);
    }
  });
}

test("mobile admin navigation drawer opens, closes, and locks background scroll", async ({ page }) => {
  const authenticated = { value: true };
  await mockAdminApi(page, authenticated);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin");

  const menuButton = page.getByRole("button", { name: "Open admin navigation" });
  await expect(menuButton).toBeVisible();
  await menuButton.click();
  const drawer = page.getByRole("dialog", { name: "Admin navigation" });
  await expect(drawer).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  await drawer.getByRole("link", { name: "Properties" }).click();
  await expect(page).toHaveURL(/\/admin\/properties$/);
  await expect(drawer).toHaveCount(0);
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");

  await menuButton.click();
  await expect(drawer).toBeVisible();
  await page.mouse.click(380, 400);
  await expect(drawer).toHaveCount(0);
});

test("desktop admin preserves the horizontal navigation and hides the hamburger", async ({ page }) => {
  const authenticated = { value: true };
  await mockAdminApi(page, authenticated);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin");

  await expect(page.getByRole("navigation", { name: "Admin navigation" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open admin navigation" })).toBeHidden();
  await expect(page.getByRole("link", { name: "Uploads" })).toBeVisible();
});
