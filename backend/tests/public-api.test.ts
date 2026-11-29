import { Types } from "mongoose";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { EnquiryModel, LeadModel, PropertyModel } from "../src/models";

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
  featured: true,
  propertyStatus: "AVAILABLE",
  publicationStatus: "PUBLISHED",
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-02T00:00:00.000Z",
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
      approvalStatus: "approved",
    });
    expect(response.body.pagination).toMatchObject({ total: 1, page: 1, limit: 9, totalPages: 1 });
    expect(response.headers["cache-control"]).toContain("s-maxage=300");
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
    const createSpy = vi.spyOn(EnquiryModel, "create").mockResolvedValue({
      _id: savedId,
      enquiryStatus: "NEW",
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
});
