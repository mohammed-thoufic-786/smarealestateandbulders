import { test, expect, type Page } from "@playwright/test";

const WHATSAPP_NUMBER = "919150128777";
const FACEBOOK_URL = "https://www.facebook.com/share/1UP65RyDmK/";
const INSTAGRAM_URL = "https://www.instagram.com/s.m.a_realestate_and_builders";
const GENERAL_MESSAGE =
  "Hello SMA REALESTATE AND BUILDERS, I would like to enquire about your properties and services. Please contact me.";

async function acceptAnalyticsConsent(page: Page) {
  const banner = page.getByRole("dialog", { name: "Analytics consent" });
  if (await banner.isVisible()) {
    await banner.getByRole("button", { name: "Accept" }).click();
    await expect(banner).toBeHidden();
  }
}

const LOCATIONS = [
  { name: "Salem", slug: "salem" },
  { name: "Ulundurpet", slug: "ulundurpet" },
  { name: "Villupuram", slug: "villupuram" },
  { name: "Vikravandi", slug: "vikravandi" },
  { name: "Acharapakam", slug: "acharapakam" },
  { name: "Melmaruvathur", slug: "melmaruvathur" },
  { name: "Madurantakam", slug: "madurantakam" },
  { name: "Kanchipuram", slug: "kanchipuram" },
  { name: "Vandavasi", slug: "vandavasi" },
];

test("WhatsApp and social links use the business configuration", async ({ page }) => {
  await page.goto("/");

  const floating = page.getByRole("link", { name: /chat with sma real estate.*whatsapp/i });
  await expect(floating).toBeVisible();
  const whatsappHref = (await floating.getAttribute("href")) ?? "";
  expect(whatsappHref).toContain(`https://wa.me/${WHATSAPP_NUMBER}`);
  expect(decodeURIComponent(whatsappHref)).toContain(GENERAL_MESSAGE);

  await expect(page.locator('footer a[aria-label="Facebook"]')).toHaveAttribute("href", FACEBOOK_URL);
  await expect(page.locator('footer a[aria-label="Instagram"]')).toHaveAttribute("href", INSTAGRAM_URL);
});

test("analytics consent can be accepted and persists", async ({ page }) => {
  await page.goto("/");

  const banner = page.getByRole("dialog", { name: "Analytics consent" });
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: "Accept" }).click();
  await expect(banner).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("sma-analytics-consent"))).toBe("accepted");

  if (process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID) {
    await expect
      .poll(() => page.evaluate(() => typeof Reflect.get(window, "clarity") === "function"))
      .toBe(true);
  }
  if (process.env.NEXT_PUBLIC_META_PIXEL_ID) {
    await expect
      .poll(() => page.evaluate(() => typeof Reflect.get(window, "fbq") === "function"))
      .toBe(true);
  }
});

test("property enquiry modal uses the exact property", async ({ page }) => {
  await page.goto("/property/kmb-garden");

  await page.getByRole("button", { name: /enquire now/i }).first().click();

  const dialog = page.getByRole("dialog", { name: /enquire about this property/i });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("K.M.B GARDEN");
});

test("contact form opens WhatsApp with visitor details", async ({ page }) => {
  await page.route("**/api/v1/public/leads", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ success: true, data: { id: "test-lead" } }),
    });
  });
  await page.goto("/contact");

  const contact = page.getByTestId("contact-grid");
  const popupPromise = page.waitForEvent("popup");
  await contact.getByLabel(/full name/i).fill("E2E Integration Buyer");
  await contact.getByLabel(/phone number/i).fill("+91 98765 43210");
  await contact.getByLabel(/email address/i).fill("integration@example.com");
  await contact.getByLabel(/message/i).fill("Please share current options.");
  await contact.getByRole("button", { name: /send via whatsapp/i }).click();

  const popup = await popupPromise;
  await popup.waitForLoadState("domcontentloaded").catch(() => undefined);
  const popupUrl = new URL(popup.url());
  const text = popupUrl.searchParams.get("text") ?? "";
  expect(popupUrl.href).toContain(WHATSAPP_NUMBER);
  expect(text).toContain("Name: E2E Integration Buyer");
  expect(text).toContain("Phone: +91 98765 43210");
  expect(text).toContain("Email: integration@example.com");
  expect(text).toContain("Message: Please share current options.");
  await popup.close();
});

test("explore by property type opens a crawlable type page", async ({ page }) => {
  await page.goto("/");
  await acceptAnalyticsConsent(page);

  const link = page.getByRole("link", { name: /residential plot/i }).first();
  await expect(link).toHaveAttribute("href", "/buy/type/residential-plot");
  await link.click();
  await expect(page).toHaveURL("/buy/type/residential-plot");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Residential Plot for Sale");
});

test("explore by location opens a crawlable location page", async ({ page }) => {
  await page.goto("/");
  await acceptAnalyticsConsent(page);

  for (const location of LOCATIONS) {
    const link = page.getByRole("link", {
      name: `View properties and enquiries in ${location.name}`,
      exact: true,
    });
    await expect(link).toHaveAttribute("href", `/locations/${location.slug}`);
    await link.click();
    await expect(page).toHaveURL(`/locations/${location.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(location.name);
    await page.goto("/");
  }
});
