import { Types } from "mongoose";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import {
  ActivityLogModel,
  EnquiryModel,
  LeadModel,
  PropertyModel,
  SiteVisitModel,
  UserModel,
} from "../src/models";
import { hashPassword } from "../src/services/password.service";

const app = createApp();

function selectExecQuery<T>(value: T) {
  return {
    select: () => ({
      exec: async () => value,
    }),
  } as never;
}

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

async function authenticatedAgent() {
  const admin = new UserModel({
    name: "Site Admin",
    email: "admin@example.com",
    passwordHash: await hashPassword("StrongPassword123!"),
    role: "SUPER_ADMIN",
    isActive: true,
  });

  vi.spyOn(UserModel, "findOne").mockReturnValue(selectExecQuery(admin));
  vi.spyOn(UserModel, "findById").mockReturnValue(selectExecQuery(admin));
  vi.spyOn(UserModel, "updateOne").mockReturnValue(execQuery({ acknowledged: true }));
  vi.spyOn(ActivityLogModel, "create").mockResolvedValue({} as never);

  const agent = request.agent(app);
  const csrf = await agent.get("/api/v1/auth/csrf");
  const login = await agent
    .post("/api/v1/auth/login")
    .set("x-csrf-token", csrf.body.data.csrfToken)
    .send({ email: "admin@example.com", password: "StrongPassword123!" });

  expect(login.status).toBe(200);

  return { agent, csrfToken: csrf.body.data.csrfToken as string, admin };
}

const validProperty = {
  title: "Residential plot in Salem",
  description: "A clear-title residential plot near the city centre.",
  propertyType: "PLOT",
  listingType: "SALE",
  price: 4500000,
  location: "Fairlands",
  city: "Salem",
  address: "12 Main Road, Fairlands",
};

describe("Phase 5 protected admin API", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects unauthenticated admin access", async () => {
    const response = await request(app).get("/api/v1/admin/dashboard");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects unauthenticated admin enquiry access", async () => {
    const response = await request(app).get("/api/v1/admin/enquiries");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects unauthenticated admin site-visit access", async () => {
    const response = await request(app).get("/api/v1/admin/site-visits");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("lists properties with pagination", async () => {
    const { agent } = await authenticatedAgent();
    const id = new Types.ObjectId();
    vi.spyOn(PropertyModel, "find").mockReturnValue(
      leanQuery([{ _id: id, title: "Residential plot in Salem", slug: "residential-plot-in-salem" }]),
    );
    vi.spyOn(PropertyModel, "countDocuments").mockReturnValue(execQuery(1));

    const response = await agent.get("/api/v1/admin/properties?page=1&limit=10&propertyType=PLOT");

    expect(response.status).toBe(200);
    expect(response.body.data.items[0].id).toBe(id.toString());
    expect(response.body.pagination).toMatchObject({ total: 1, page: 1, limit: 10, totalPages: 1 });
  });

  it("validates property creation payloads", async () => {
    const { agent, csrfToken } = await authenticatedAgent();

    const response = await agent
      .post("/api/v1/admin/properties")
      .set("x-csrf-token", csrfToken)
      .send({ title: "Too short" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates a property with an admin actor", async () => {
    const { agent, csrfToken, admin } = await authenticatedAgent();
    const id = new Types.ObjectId();
    const createSpy = vi
      .spyOn(PropertyModel, "create")
      .mockResolvedValue({ _id: id, ...validProperty, slug: "residential-plot-in-salem" } as never);

    const response = await agent
      .post("/api/v1/admin/properties")
      .set("x-csrf-token", csrfToken)
      .send(validProperty);

    expect(response.status).toBe(201);
    expect(response.body.data.slug).toBe("residential-plot-in-salem");
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({ createdBy: admin._id.toString(), updatedBy: admin._id.toString() }),
    );
  });

  it("archives a property instead of deleting it", async () => {
    const { agent, csrfToken } = await authenticatedAgent();
    const id = new Types.ObjectId();
    vi.spyOn(PropertyModel, "findById").mockReturnValue(
      leanQuery({ _id: id, publicationStatus: "PUBLISHED" }),
    );
    vi.spyOn(PropertyModel, "findOneAndUpdate").mockReturnValue(
      leanQuery({ _id: id, publicationStatus: "ARCHIVED" }),
    );

    const response = await agent
      .delete(`/api/v1/admin/properties/${id.toString()}`)
      .set("x-csrf-token", csrfToken);

    expect(response.status).toBe(200);
    expect(response.body.data.publicationStatus).toBe("ARCHIVED");
  });

  it("does not advance updatedAt for an unchanged property patch", async () => {
    const { agent, csrfToken } = await authenticatedAgent();
    const id = new Types.ObjectId();
    const existing = {
      _id: id,
      ...validProperty,
      priceUnit: "TOTAL",
      state: "Tamil Nadu",
      areaUnit: "SQFT",
      amenities: [],
      images: [],
      documents: [],
      propertyStatus: "AVAILABLE",
      publicationStatus: "DRAFT",
      featured: false,
      updatedAt: new Date("2026-11-02T00:00:00.000Z"),
    };
    vi.spyOn(PropertyModel, "findById").mockReturnValue(leanQuery(existing));
    const updateSpy = vi.spyOn(PropertyModel, "findOneAndUpdate");

    const response = await agent
      .patch(`/api/v1/admin/properties/${id.toString()}`)
      .set("x-csrf-token", csrfToken)
      .send(validProperty);

    expect(response.status).toBe(200);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(response.body.data.updatedAt).toBe("2026-11-02T00:00:00.000Z");
  });

  it("does not re-archive an already archived property", async () => {
    const { agent, csrfToken } = await authenticatedAgent();
    const id = new Types.ObjectId();
    vi.spyOn(PropertyModel, "findById").mockReturnValue(
      leanQuery({
        _id: id,
        publicationStatus: "ARCHIVED",
        updatedAt: new Date("2026-11-03T00:00:00.000Z"),
      }),
    );
    const updateSpy = vi.spyOn(PropertyModel, "findOneAndUpdate");

    const response = await agent
      .delete(`/api/v1/admin/properties/${id.toString()}`)
      .set("x-csrf-token", csrfToken);

    expect(response.status).toBe(200);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(response.body.data.updatedAt).toBe("2026-11-03T00:00:00.000Z");
  });

  it("updates a lead and appends a note", async () => {
    const { agent, csrfToken, admin } = await authenticatedAgent();
    const id = new Types.ObjectId();
    const updateSpy = vi
      .spyOn(LeadModel, "findByIdAndUpdate")
      .mockReturnValue(leanQuery({ _id: id, status: "CONTACTED" }));

    const response = await agent
      .patch(`/api/v1/admin/leads/${id.toString()}`)
      .set("x-csrf-token", csrfToken)
      .send({ status: "CONTACTED", note: "Called and confirmed interest" });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("CONTACTED");
    expect(updateSpy).toHaveBeenCalledWith(
      id.toString(),
      expect.objectContaining({
        $set: expect.objectContaining({ status: "CONTACTED" }),
        $push: { notes: expect.objectContaining({ author: admin._id.toString() }) },
      }),
      expect.anything(),
    );
  });

  it("updates an enquiry and records history", async () => {
    const { agent, csrfToken } = await authenticatedAgent();
    const id = new Types.ObjectId();
    vi.spyOn(EnquiryModel, "findById").mockReturnValue(leanQuery({ enquiryStatus: "NEW" }));
    const updateSpy = vi
      .spyOn(EnquiryModel, "findByIdAndUpdate")
      .mockReturnValue(leanQuery({ _id: id, enquiryStatus: "CONTACTED" }));

    const response = await agent
      .patch(`/api/v1/admin/enquiries/${id.toString()}`)
      .set("x-csrf-token", csrfToken)
      .send({ enquiryStatus: "CONTACTED", note: "Sent acknowledgement" });

    expect(response.status).toBe(200);
    expect(response.body.data.enquiryStatus).toBe("CONTACTED");
    expect(updateSpy).toHaveBeenCalledWith(
      id.toString(),
      expect.objectContaining({ $push: expect.objectContaining({ history: expect.anything() }) }),
      expect.anything(),
    );
  });

  it("lists Mongo-backed site visits for admins", async () => {
    const { agent } = await authenticatedAgent();
    const id = new Types.ObjectId();
    vi.spyOn(SiteVisitModel, "find").mockReturnValue(
      leanQuery([{ _id: id, customerName: "Site Visitor", status: "REQUESTED" }]),
    );
    vi.spyOn(SiteVisitModel, "countDocuments").mockReturnValue(execQuery(1));

    const response = await agent.get("/api/v1/admin/site-visits?limit=10");

    expect(response.status).toBe(200);
    expect(response.body.data.items[0]).toMatchObject({
      id: id.toString(),
      customerName: "Site Visitor",
      status: "REQUESTED",
    });
    expect(response.body.pagination).toMatchObject({ total: 1, page: 1, limit: 10 });
  });

  it("updates a site visit and records history for admins", async () => {
    const { agent, csrfToken, admin } = await authenticatedAgent();
    const id = new Types.ObjectId();
    vi.spyOn(SiteVisitModel, "findById").mockReturnValue(leanQuery({ status: "REQUESTED" }));
    const updateSpy = vi
      .spyOn(SiteVisitModel, "findByIdAndUpdate")
      .mockReturnValue(leanQuery({ _id: id, status: "CONFIRMED" }));

    const response = await agent
      .patch(`/api/v1/admin/site-visits/${id.toString()}`)
      .set("x-csrf-token", csrfToken)
      .send({ status: "CONFIRMED", note: "Confirmed with customer" });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("CONFIRMED");
    expect(updateSpy).toHaveBeenCalledWith(
      id.toString(),
      expect.objectContaining({
        $set: expect.objectContaining({ status: "CONFIRMED" }),
        $push: expect.objectContaining({
          history: expect.objectContaining({ actor: admin._id.toString() }),
        }),
      }),
      expect.anything(),
    );
  });

  it("returns dashboard summary counts and recent activity", async () => {
    const { agent } = await authenticatedAgent();
    vi.spyOn(PropertyModel, "countDocuments")
      .mockReturnValueOnce(execQuery(10))
      .mockReturnValueOnce(execQuery(4))
      .mockReturnValueOnce(execQuery(5))
      .mockReturnValueOnce(execQuery(1));
    vi.spyOn(EnquiryModel, "countDocuments")
      .mockReturnValueOnce(execQuery(7))
      .mockReturnValueOnce(execQuery(2));
    vi.spyOn(LeadModel, "countDocuments")
      .mockReturnValueOnce(execQuery(9))
      .mockReturnValueOnce(execQuery(3));
    vi.spyOn(SiteVisitModel, "countDocuments")
      .mockReturnValueOnce(execQuery(6))
      .mockReturnValueOnce(execQuery(4));
    vi.spyOn(ActivityLogModel, "find").mockReturnValue(leanQuery([{ _id: new Types.ObjectId(), action: "LOGIN" }]));

    const response = await agent.get("/api/v1/admin/dashboard");

    expect(response.status).toBe(200);
    expect(response.body.data.properties).toEqual({ total: 10, published: 4, draft: 5, archived: 1 });
    expect(response.body.data.enquiries).toEqual({ total: 7, new: 2 });
    expect(response.body.data.leads).toEqual({ total: 9, new: 3 });
    expect(response.body.data.siteVisits).toEqual({ total: 6, requested: 4 });
    expect(response.body.data.recentActivity).toHaveLength(1);
  });
});
