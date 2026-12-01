import { Types } from "mongoose";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import {
  EnquiryModel,
  LeadModel,
  PropertyModel,
  SiteVisitModel,
} from "../src/models";
import { OFFICIAL_PROPERTIES } from "../scripts/official-properties";

const app = createApp();

function execQuery<T>(value: T) {
  return {
    exec: async () => value,
  } as never;
}

function leanQuery<T>(value: T) {
  const chain = {
    sort: () => chain,
    skip: () => chain,
    limit: () => chain,
    lean: () => chain,
    select: () => chain,
    exec: async () => value,
  };
  return chain as never;
}

const propertyRecord = {
  _id: new Types.ObjectId(),
  title: "Kurunji Garden",
  slug: "kurunji-garden",
  description: "A DTCP approved residential layout in Narasinganur.",
  propertyType: "PLOT",
  listingType: "SALE",
  price: 4500000,
  priceUnit: "TOTAL",
  location: "Narasinganur near Kootteradu",
  city: "Villupuram",
  state: "Tamil Nadu",
  address: "Narasinganur, Villupuram",
  shortLocation: "Narasinganur, Villupuram",
  district: "Villupuram",
  pincode: "",
  landArea: 1200,
  areaUnit: "SQFT",
  facing: "NORTH",
  amenities: ["Gated community"],
  images: [{ url: "https://res.cloudinary.com/demo/image/upload/site.jpg", alt: "Site", isFeatured: true }],
  documents: [{ label: "Original brochure", url: "/brochure.pdf", verified: false }],
  approvalNotes: "DTCP approved as printed in the brochure.",
  dtcpNumber: "223/2024",
  verified: false,
  featured: true,
  propertyStatus: "AVAILABLE",
  publicationStatus: "PUBLISHED",
  createdAt: new Date("2026-11-01T00:00:00.000Z"),
  updatedAt: new Date("2026-11-02T00:00:00.000Z"),
};

async function publicAgent() {
  const agent = request.agent(app);
  const csrf = await agent.get("/api/v1/auth/csrf");
  return { agent, csrfToken: csrf.body.data.csrfToken as string };
}

describe("Phase 9 public API", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lists published properties in the frontend property shape", async () => {
    vi.spyOn(PropertyModel, "find").mockReturnValue(leanQuery([propertyRecord]));
    vi.spyOn(PropertyModel, "countDocuments").mockReturnValue(execQuery(1));

    const response = await request(app).get("/api/v1/public/properties?limit=9&sort=recent");

    expect(response.status).toBe(200);
    expect(response.body.data.items[0]).toMatchObject({
      slug: "kurunji-garden",
      category: "residential_plot",
      listingType: "buy",
      priceUnit: "total",
      location: {
        city: "Villupuram",
        shortLocation: "Narasinganur, Villupuram",
        district: "Villupuram",
        pincode: "",
      },
      specifications: { plotArea: 1200, facing: "north" },
      documents: [{ label: "Original brochure", url: "/brochure.pdf", verified: false }],
      approvalNotes: "DTCP approved as printed in the brochure.",
      dtcpNumber: "223/2024",
      approvalStatus: "pending",
      verified: false,
    });
    expect(response.body.data.items[0]).toMatchObject({
      createdAt: "2026-11-01T00:00:00.000Z",
      updatedAt: "2026-11-02T00:00:00.000Z",
      publishedAt: "2026-11-02T00:00:00.000Z",
    });
    expect(response.body.pagination).toMatchObject({ total: 1, page: 1, limit: 9, totalPages: 1 });
    expect(response.headers["cache-control"]).toContain("s-maxage=300");
  });

  it("keeps all four official projects public while leaving their documents unverified", async () => {
    const officialRecords = OFFICIAL_PROPERTIES.map((property) => ({
      ...propertyRecord,
      _id: new Types.ObjectId(),
      title: property.title,
      slug: property.slug,
      description: property.description,
      documents: property.documents,
      approvalNotes: property.approvalNotes,
      dtcpNumber: property.dtcpNumber,
      publicationStatus: "PUBLISHED",
      propertyStatus: "AVAILABLE",
    }));
    vi.spyOn(PropertyModel, "find").mockReturnValue(leanQuery(officialRecords));
    vi.spyOn(PropertyModel, "countDocuments").mockReturnValue(execQuery(officialRecords.length));

    const response = await request(app).get("/api/v1/public/properties?limit=9");

    expect(response.status).toBe(200);
    expect(response.body.data.items.map((item: { slug: string }) => item.slug)).toEqual(
      OFFICIAL_PROPERTIES.map((property) => property.slug),
    );
    for (const item of response.body.data.items) {
      expect(item.approvalStatus).toBe("pending");
      expect(item.verified).toBe(false);
      expect(item.documents.every((document: { verified: boolean }) => !document.verified)).toBe(
        true,
      );
    }
  });

  it("filters by the property verification flag instead of publication status", async () => {
    const findSpy = vi.spyOn(PropertyModel, "find").mockReturnValue(leanQuery([propertyRecord]));
    vi.spyOn(PropertyModel, "countDocuments").mockReturnValue(execQuery(1));

    const response = await request(app).get("/api/v1/public/properties?verified=true");

    expect(response.status).toBe(200);
    expect(findSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        publicationStatus: "PUBLISHED",
        propertyStatus: { $in: ["AVAILABLE", "UNDER_OFFER"] },
        verified: true,
      }),
    );
  });

  it("reports a verified approval document without inventing property verification", async () => {
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(
      leanQuery({
        ...propertyRecord,
        documents: [{ label: "DTCP approval letter", url: "/dtcp.pdf", verified: true }],
      }),
    );

    const response = await request(app).get("/api/v1/public/properties/kurunji-garden");

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      approvalStatus: "approved",
      verified: false,
      documents: [{ label: "DTCP approval letter", url: "/dtcp.pdf", verified: true }],
    });
  });

  it("does not treat an unrelated verified document as approval evidence", async () => {
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(
      leanQuery({
        ...propertyRecord,
        documents: [{ label: "Title deed", url: "/title-deed.pdf", verified: true }],
      }),
    );

    const response = await request(app).get("/api/v1/public/properties/kurunji-garden");

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      approvalStatus: "pending",
      verified: false,
      documents: [{ label: "Title deed", url: "/title-deed.pdf", verified: true }],
    });
  });

  it("applies visibility, district and featured filters", async () => {
    const findSpy = vi.spyOn(PropertyModel, "find").mockReturnValue(leanQuery([propertyRecord]));
    vi.spyOn(PropertyModel, "countDocuments").mockReturnValue(execQuery(1));

    const response = await request(app).get(
      "/api/v1/public/properties?featured=true&district=Villupuram&listingType=buy&sort=relevant",
    );

    expect(response.status).toBe(200);
    expect(findSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        publicationStatus: "PUBLISHED",
        propertyStatus: { $in: ["AVAILABLE", "UNDER_OFFER"] },
        featured: true,
        district: { $regex: "Villupuram", $options: "i" },
        listingType: "SALE",
      }),
    );
  });

  it("returns an empty paginated result when no properties are eligible", async () => {
    vi.spyOn(PropertyModel, "find").mockReturnValue(leanQuery([]));
    vi.spyOn(PropertyModel, "countDocuments").mockReturnValue(execQuery(0));

    const response = await request(app).get("/api/v1/public/properties?listingType=buy");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.items).toEqual([]);
    expect(response.body.pagination).toMatchObject({ total: 0, page: 1, limit: 9, totalPages: 1 });
  });

  it("gets a published property by slug", async () => {
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(leanQuery(propertyRecord));

    const response = await request(app).get("/api/v1/public/properties/kurunji-garden");

    expect(response.status).toBe(200);
    expect(response.body.data.slug).toBe("kurunji-garden");
    expect(response.body.data.images[0].isCover).toBe(true);
    expect(response.headers["cache-control"]).toContain("s-maxage=300");
  });

  it("creates a public lead from the contact form", async () => {
    const { agent, csrfToken } = await publicAgent();
    const propertyId = new Types.ObjectId();
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(leanQuery({ _id: propertyId }));
    const createSpy = vi.spyOn(LeadModel, "create").mockResolvedValue({
      _id: new Types.ObjectId(),
      status: "NEW",
    } as never);

    const response = await agent
      .post("/api/v1/public/leads")
      .set("x-csrf-token", csrfToken)
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 11111",
        email: "buyer@example.com",
        message: "Please share plot availability.",
        source: "CONTACT_FORM",
        propertySlug: "kurunji-garden",
      });

    expect(response.status).toBe(201);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        customerName: "Interested Buyer",
        source: "CONTACT_FORM",
        interestedProperty: propertyId.toString(),
      }),
    );
  });

  it("creates a public enquiry for a site visit request", async () => {
    const { agent, csrfToken } = await publicAgent();
    const propertyId = new Types.ObjectId();
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(leanQuery({ _id: propertyId }));
    vi.spyOn(EnquiryModel, "findOne").mockReturnValue(leanQuery(null));
    const createSpy = vi.spyOn(EnquiryModel, "create").mockResolvedValue({
      _id: new Types.ObjectId(),
      enquiryStatus: "NEW",
    } as never);

    const response = await agent
      .post("/api/v1/public/enquiries")
      .set("x-csrf-token", csrfToken)
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 22222",
        message: "I would like to visit the site.",
        enquirySource: "SITE_VISIT",
        propertySlug: "kurunji-garden",
        preferredDate: "2026-12-02",
        preferredTime: "11:00",
        contactPreference: "whatsapp",
      });

    expect(response.status).toBe(201);
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        enquirySource: "SITE_VISIT",
        propertyId: propertyId.toString(),
        message: expect.stringContaining("Preferred date: 2026-12-02"),
      }),
    );
  });

  it("creates a property enquiry with a saved enquiry id", async () => {
    const { agent, csrfToken } = await publicAgent();
    const propertyId = new Types.ObjectId();
    const savedId = new Types.ObjectId();
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(
      leanQuery({ _id: propertyId, title: "Kurunji Garden" }),
    );
    vi.spyOn(EnquiryModel, "findOne").mockReturnValue(leanQuery(null));
    const createSpy = vi.spyOn(EnquiryModel, "create").mockResolvedValue({
      _id: savedId,
      enquiryStatus: "NEW",
      propertyId,
      propertyTitle: "Kurunji Garden",
    } as never);

    const response = await agent
      .post("/api/v1/public/enquiries")
      .set("x-csrf-token", csrfToken)
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 44444",
        enquirySource: "WEBSITE",
        propertyId: propertyId.toString(),
        contactPreference: "whatsapp",
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      id: savedId.toString(),
      enquiryId: savedId.toString(),
      status: "NEW",
      propertyId: propertyId.toString(),
      propertyTitle: "Kurunji Garden",
    });
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        customerName: "Interested Buyer",
        phone: "+91 90000 44444",
        message: "I am interested in Kurunji Garden.\nContact preference: whatsapp",
        propertyId: propertyId.toString(),
        propertyTitle: "Kurunji Garden",
        enquirySource: "WEBSITE",
        enquiryStatus: "NEW",
      }),
    );
  });

  it("rejects an enquiry for a missing property", async () => {
    const { agent, csrfToken } = await publicAgent();
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(leanQuery(null));
    const createSpy = vi.spyOn(EnquiryModel, "create");

    const response = await agent
      .post("/api/v1/public/enquiries")
      .set("x-csrf-token", csrfToken)
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 55555",
        message: "Please share details.",
        enquirySource: "WEBSITE",
        propertyId: new Types.ObjectId().toString(),
      });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("validates enquiry payloads and required property references", async () => {
    const { agent, csrfToken } = await publicAgent();

    const invalid = await agent
      .post("/api/v1/public/enquiries")
      .set("x-csrf-token", csrfToken)
      .send({ customerName: "A", phone: "abc", enquirySource: "UNKNOWN" });
    expect(invalid.status).toBe(422);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");

    const missingProperty = await agent
      .post("/api/v1/public/enquiries")
      .set("x-csrf-token", csrfToken)
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 66666",
        message: "Please share details.",
        enquirySource: "WEBSITE",
      });
    expect(missingProperty.status).toBe(422);
    expect(missingProperty.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("does not report success when enquiry persistence fails", async () => {
    const { agent, csrfToken } = await publicAgent();
    const propertyId = new Types.ObjectId();
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(
      leanQuery({ _id: propertyId, title: "Kurunji Garden" }),
    );
    vi.spyOn(EnquiryModel, "findOne").mockReturnValue(leanQuery(null));
    vi.spyOn(EnquiryModel, "create").mockRejectedValue(new Error("database unavailable"));

    const response = await agent
      .post("/api/v1/public/enquiries")
      .set("x-csrf-token", csrfToken)
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 77777",
        enquirySource: "WEBSITE",
        propertyId: propertyId.toString(),
      });

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("INTERNAL_ERROR");
  });

  it("requires CSRF for public enquiry writes", async () => {
    const response = await request(app)
      .post("/api/v1/public/enquiries")
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 88888",
        message: "Please share details.",
        enquirySource: "WEBSITE",
        propertyId: new Types.ObjectId().toString(),
      });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CSRF_INVALID");
  });

  it("validates public submissions", async () => {
    const { agent, csrfToken } = await publicAgent();

    const response = await agent
      .post("/api/v1/public/leads")
      .set("x-csrf-token", csrfToken)
      .send({ customerName: "A", phone: "abc", source: "UNKNOWN" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("requires CSRF for public writes", async () => {
    const response = await request(app)
      .post("/api/v1/public/leads")
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 33333",
        source: "CONTACT_FORM",
      });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CSRF_INVALID");
  });

  it("creates a first-class Mongo-backed site visit", async () => {
    const { agent, csrfToken } = await publicAgent();
    const propertyId = new Types.ObjectId();
    const savedId = new Types.ObjectId();
    const preferredDate = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(
      leanQuery({ _id: propertyId, title: "Kurunji Garden" }),
    );
    vi.spyOn(SiteVisitModel, "findOne").mockReturnValue(leanQuery(null));
    const createSpy = vi.spyOn(SiteVisitModel, "create").mockResolvedValue({
      _id: savedId,
      status: "REQUESTED",
      propertyId,
      propertyTitle: "Kurunji Garden",
    } as never);

    const response = await agent
      .post("/api/v1/public/site-visits")
      .set("x-csrf-token", csrfToken)
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 99999",
        email: "buyer@example.com",
        message: "Please arrange a visit.",
        propertySlug: "kurunji-garden",
        preferredDate,
        preferredTime: "11:00",
        contactPreference: "whatsapp",
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      id: savedId.toString(),
      status: "REQUESTED",
      propertyId: propertyId.toString(),
    });
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        propertyId: propertyId.toString(),
        propertyTitle: "Kurunji Garden",
        preferredTime: "11:00",
        contactPreference: "whatsapp",
        status: "REQUESTED",
      }),
    );
  });

  it("rejects an invalid site-visit date", async () => {
    const { agent, csrfToken } = await publicAgent();
    const response = await agent
      .post("/api/v1/public/site-visits")
      .set("x-csrf-token", csrfToken)
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 12345",
        email: "buyer@example.com",
        propertySlug: "kurunji-garden",
        preferredDate: "2026-02-30",
        preferredTime: "11:00",
        contactPreference: "whatsapp",
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns the saved site visit for a duplicate submission", async () => {
    const { agent, csrfToken } = await publicAgent();
    const propertyId = new Types.ObjectId();
    const savedId = new Types.ObjectId();
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(
      leanQuery({ _id: propertyId, title: "Kurunji Garden" }),
    );
    vi.spyOn(SiteVisitModel, "findOne").mockReturnValue(
      leanQuery({
        _id: savedId,
        status: "REQUESTED",
        propertyId,
        propertyTitle: "Kurunji Garden",
      }),
    );
    const createSpy = vi.spyOn(SiteVisitModel, "create");

    const response = await agent
      .post("/api/v1/public/site-visits")
      .set("x-csrf-token", csrfToken)
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 67890",
        email: "buyer@example.com",
        propertySlug: "kurunji-garden",
        preferredDate: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
        preferredTime: "11:00",
        contactPreference: "whatsapp",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.id).toBe(savedId.toString());
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("does not expose database errors when site-visit persistence fails", async () => {
    const { agent, csrfToken } = await publicAgent();
    vi.spyOn(PropertyModel, "findOne").mockReturnValue(
      leanQuery({ _id: new Types.ObjectId(), title: "Kurunji Garden" }),
    );
    vi.spyOn(SiteVisitModel, "findOne").mockReturnValue(leanQuery(null));
    vi.spyOn(SiteVisitModel, "create").mockRejectedValue(new Error("database unavailable"));

    const response = await agent
      .post("/api/v1/public/site-visits")
      .set("x-csrf-token", csrfToken)
      .send({
        customerName: "Interested Buyer",
        phone: "+91 90000 13579",
        email: "buyer@example.com",
        propertySlug: "kurunji-garden",
        preferredDate: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
        preferredTime: "11:00",
        contactPreference: "whatsapp",
      });

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("INTERNAL_ERROR");
    expect(response.body.error.message).toBe("Internal server error.");
  });
});
