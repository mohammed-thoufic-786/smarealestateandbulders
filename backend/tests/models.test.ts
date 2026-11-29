import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import {
  ActivityLogModel,
  EnquiryModel,
  LeadModel,
  PropertyModel,
  SiteVisitModel,
  UserModel,
} from "../src/models";

const objectId = () => new Types.ObjectId();

function validProperty() {
  return {
    title: "Residential plot in Salem",
    slug: "residential-plot-salem",
    description: "A clear-title residential plot near the city centre.",
    propertyType: "PLOT",
    listingType: "SALE",
    price: 4500000,
    priceUnit: "TOTAL",
    location: "Fairlands",
    city: "Salem",
    state: "Tamil Nadu",
    address: "12 Main Road, Fairlands",
    latitude: 11.6884,
    longitude: 78.1417,
    landArea: 2400,
    areaUnit: "SQFT",
    bedrooms: 0,
    bathrooms: 0,
    facing: "NORTH",
    amenities: ["Water supply"],
    images: [{ url: "https://cdn.example.test/property-1.jpg", publicId: "property-1", order: 0 }],
    featuredImage: "https://cdn.example.test/property-1.jpg",
    propertyStatus: "AVAILABLE",
    publicationStatus: "PUBLISHED",
    featured: true,
    seoTitle: "Residential plot in Salem",
    seoDescription: "Clear-title residential plot for sale in Salem.",
    createdBy: objectId(),
    updatedBy: objectId(),
  };
}

describe("Phase 3 database models", () => {
  it("validates users and never serializes password hashes", () => {
    const user = new UserModel({
      name: "Site Admin",
      email: "ADMIN@EXAMPLE.COM",
      passwordHash: "hashed-password",
      role: "ADMIN",
      isActive: true,
    });

    expect(user.validateSync()).toBeUndefined();
    expect(user.email).toBe("admin@example.com");
    expect(user.toJSON()).not.toHaveProperty("passwordHash");
    expect(user.toJSON()).not.toHaveProperty("__v");

    const invalidRole = new UserModel({
      name: "Invalid User",
      email: "invalid@example.com",
      passwordHash: "hashed-password",
      role: "OWNER",
    });
    expect(invalidRole.validateSync()).toBeDefined();
  });

  it("validates properties and defines required search indexes", () => {
    const property = new PropertyModel(validProperty());
    expect(property.validateSync()).toBeUndefined();

    const invalidProperty = new PropertyModel({
      ...validProperty(),
      propertyType: "VILLA",
      listingType: "INVALID",
    });
    expect(invalidProperty.validateSync()).toBeDefined();

    const indexes = PropertyModel.schema.indexes().map(([fields]) => fields);
    expect(
      indexes.some(
        (fields) =>
          fields.publicationStatus === 1 && fields.propertyStatus === 1 && fields.createdAt === -1,
      ),
    ).toBe(true);
    expect(
      indexes.some(
        (fields) =>
          fields.publicationStatus === 1 && fields.propertyStatus === 1 && fields.price === 1,
      ),
    ).toBe(true);
    expect(
      indexes.some(
        (fields) =>
          fields.publicationStatus === 1 &&
          fields.propertyStatus === 1 &&
          fields.featured === -1 &&
          fields.createdAt === -1,
      ),
    ).toBe(true);
  });

  it("validates enquiries and keeps internal notes out of default reads", () => {
    const enquiry = new EnquiryModel({
      customerName: "Customer One",
      email: "customer@example.com",
      phone: "+91 98765 43210",
      message: "Interested in this property.",
      propertyId: objectId(),
      enquirySource: "WHATSAPP",
      enquiryStatus: "NEW",
      assignedTo: objectId(),
      followUpDate: new Date(),
      internalNotes: "Follow up after evening",
      history: [{ status: "NEW", actor: objectId(), note: "Enquiry received" }],
    });

    expect(enquiry.validateSync()).toBeUndefined();
    expect(EnquiryModel.schema.path("internalNotes")?.options.select).toBe(false);
    expect(enquiry.history).toHaveLength(1);
  });

  it("validates leads and their notes", () => {
    const lead = new LeadModel({
      customerName: "Customer Two",
      phone: "+91 98765 43211",
      source: "WEBSITE",
      status: "NEW",
      priority: "HIGH",
      assignedTo: objectId(),
      interestedProperty: objectId(),
      nextFollowUp: new Date(),
      notes: [{ author: objectId(), text: "Called and confirmed interest" }],
      createdBy: objectId(),
    });

    expect(lead.validateSync()).toBeUndefined();
    expect(lead.notes).toHaveLength(1);
  });

  it("validates site visits and defines source tracking indexes", () => {
    const visit = new SiteVisitModel({
      customerName: "Customer Three",
      email: "visitor@example.com",
      phone: "+91 98765 43212",
      message: "Interested in a site visit.",
      propertyId: objectId(),
      propertySlug: "residential-plot-salem",
      preferredDate: new Date(Date.now() + 86_400_000),
      preferredTime: "11:00",
      contactPreference: "whatsapp",
      status: "REQUESTED",
      internalNotes: "Call before visit",
    });

    expect(visit.validateSync()).toBeUndefined();
    expect(SiteVisitModel.schema.path("internalNotes")?.options.select).toBe(false);

    const indexes = SiteVisitModel.schema.indexes().map(([fields, options]) => ({ fields, options }));
    expect(indexes.some((index) => index.options.name === "site_visit_source_key")).toBe(true);
    expect(indexes.some((index) => index.options.name === "site_visit_dedupe_key")).toBe(true);

    const invalid = new SiteVisitModel({
      customerName: "Customer Three",
      phone: "+91 98765 43212",
      preferredDate: new Date(),
      preferredTime: "25:00",
      contactPreference: "carrier-pigeon",
    });
    expect(invalid.validateSync()).toBeDefined();
  });

  it("redacts sensitive activity log details before validation", () => {
    const log = new ActivityLogModel({
      actor: objectId(),
      action: "UPDATE",
      targetType: "PROPERTY",
      targetId: objectId(),
      details: {
        password: "secret-value",
        nested: { apiKey: "secret-key", safe: "visible" },
        uri: "mongodb://user:pass@example.invalid/db",
        header: "Bearer token-value",
      },
      ipAddress: "127.0.0.1",
      userAgent: "vitest",
    });

    expect(log.validateSync()).toBeUndefined();
    const details = log.details as Record<string, unknown>;
    const nested = details.nested as Record<string, unknown>;
    expect(details.password).toBe("[REDACTED]");
    expect(nested.apiKey).toBe("[REDACTED]");
    expect(nested.safe).toBe("visible");
    expect(details.uri).toBe("mongodb://[REDACTED]@example.invalid/db");
    expect(details.header).toBe("Bearer [REDACTED]");
  });
});
