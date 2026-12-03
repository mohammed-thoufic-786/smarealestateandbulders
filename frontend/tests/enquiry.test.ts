import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildEnquiryWhatsappUrl,
  claimEnquirySubmission,
  releaseEnquirySubmission,
  validateEnquiryForm,
} from "@/lib/enquiry";
import { PublicSubmissionError, submitPublicEnquiry } from "@/lib/public-submissions";

function form(overrides = {}) {
  return {
    customerName: "Ravi Kumar",
    phone: "9876543210",
    email: "ravi@example.com",
    message: "Please share the price.",
    propertyId: "507f1f77bcf86cd799439011",
    propertyTitle: "Kurunji Garden",
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("property enquiry form", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("validates required fields and Indian mobile numbers", () => {
    expect(validateEnquiryForm(form())).toEqual({});
    expect(
      validateEnquiryForm(
        form({ customerName: "A", phone: "12345", email: "bad-email", propertyId: "" }),
      ),
    ).toMatchObject({
      customerName: "Please enter your full name.",
      phone: "Enter a valid 10-digit Indian mobile number.",
      email: "Enter a valid email address.",
      propertyId: "Property details are missing. Please reopen the enquiry form.",
    });
  });

  it("allows an optional message and email", () => {
    expect(
      validateEnquiryForm(form({ email: "", message: "", propertyId: "507f1f77bcf86cd799439011" })),
    ).toEqual({});
  });

  it("generates a WhatsApp URL only from saved enquiry data", () => {
    const url = buildEnquiryWhatsappUrl({
      customerName: "Ravi Kumar",
      customerPhone: "9876543210",
      customerEmail: "ravi@example.com",
      propertyTitle: "Kurunji Garden",
      propertyId: "507f1f77bcf86cd799439011",
      enquiryId: "enquiry-123",
      customerMessage: "Please share the price.",
    });

    expect(url.startsWith("https://wa.me/919150128777?text=")).toBe(true);
    const message = decodeURIComponent(url.split("?text=")[1]);
    expect(message).toContain("Hello SMA REALESTATE AND BUILDERS,");
    expect(message).toContain("Name: Ravi Kumar");
    expect(message).toContain("Mobile: 9876543210");
    expect(message).toContain("Property: Kurunji Garden");
    expect(message).toContain("Property ID: 507f1f77bcf86cd799439011");
    expect(message).toContain("Enquiry ID: enquiry-123");
    expect(message).toContain("Please contact me regarding this property.");
  });

  it("prevents duplicate submissions and releases tokens after failure", () => {
    const values = form();
    const token = claimEnquirySubmission(values);
    expect(token).toBeTruthy();
    expect(claimEnquirySubmission(values)).toBeNull();
    releaseEnquirySubmission(token);
    expect(claimEnquirySubmission(values)).toBeTruthy();
    releaseEnquirySubmission(token);
  });

  it("rejects a failed API response instead of returning an enquiry id", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { csrfToken: "public-token" } }))
      .mockResolvedValueOnce(
        jsonResponse({ success: false, error: { code: "INTERNAL_ERROR", message: "Save failed" } }, 500),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      submitPublicEnquiry({
        name: "Ravi Kumar",
        phone: "9876543210",
        message: "Please share the price.",
        propertyId: "507f1f77bcf86cd799439011",
        enquirySource: "WEBSITE",
        contactPreference: "whatsapp",
      }),
    ).rejects.toBeInstanceOf(PublicSubmissionError);
  });
});
