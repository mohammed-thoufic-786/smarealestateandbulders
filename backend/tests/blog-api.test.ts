import { Types } from "mongoose";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { ActivityLogModel, BlogModel, UserModel } from "../src/models";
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

async function authenticatedAgent(role: "SUPER_ADMIN" | "ADMIN" | "STAFF" = "SUPER_ADMIN") {
  const admin = new UserModel({
    name: "Blog Admin",
    email: "blog-admin@example.com",
    passwordHash: await hashPassword("StrongPassword123!"),
    role,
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
    .send({ email: "blog-admin@example.com", password: "StrongPassword123!" });

  expect(login.status).toBe(200);

  return { agent, csrfToken: csrf.body.data.csrfToken as string, admin };
}

const validBlog = {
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

const blogRecord = {
  _id: new Types.ObjectId(),
  ...validBlog,
  slug: "how-to-verify-plots-before-buying",
  tags: ["plots"],
  secondaryKeywords: [],
  frequency: "CUSTOM",
  readingMinutes: 1,
  internalLinks: [],
  inboundLinks: [],
  externalLinks: [],
  seoTitle: "Old SEO title",
  publishedAt: new Date("2026-01-10T00:00:00.000Z"),
  createdAt: new Date("2026-01-09T00:00:00.000Z"),
  updatedAt: new Date("2026-01-11T00:00:00.000Z"),
};

async function patchBlog(
  payload: Record<string, unknown>,
  existing: Record<string, unknown> = blogRecord,
) {
  const { agent, csrfToken } = await authenticatedAgent();
  vi.spyOn(BlogModel, "findById").mockReturnValue(leanQuery({ ...existing }));
  const updateSpy = vi
    .spyOn(BlogModel, "findOneAndUpdate")
    .mockReturnValue(leanQuery({ ...existing, ...payload }));
  const response = await agent
    .patch(`/api/v1/admin/blog/${blogRecord._id.toString()}`)
    .set("x-csrf-token", csrfToken)
    .send(payload);

  return { response, updateSpy };
}

describe("blog admin API", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects unauthenticated admin blog access", async () => {
    const response = await request(app).get("/api/v1/admin/blog");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("filters and paginates admin articles across slug and category", async () => {
    const { agent } = await authenticatedAgent();
    const findSpy = vi.spyOn(BlogModel, "find").mockReturnValue(leanQuery([blogRecord]));
    vi.spyOn(BlogModel, "countDocuments").mockReturnValue(execQuery(21));

    const response = await agent.get(
      "/api/v1/admin/blog?q=guide&status=PUBLISHED&page=2&limit=20",
    );

    expect(response.status).toBe(200);
    expect(response.body.pagination).toMatchObject({
      total: 21,
      page: 2,
      limit: 20,
      totalPages: 2,
    });
    const filter = findSpy.mock.calls[0]?.[0] as {
      status?: string;
      $or?: Array<Record<string, unknown>>;
    };
    expect(filter.status).toBe("PUBLISHED");
    expect(filter.$or).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ slug: expect.any(Object) }),
        expect.objectContaining({ category: expect.any(Object) }),
      ]),
    );
  });

  it("forbids staff from creating articles", async () => {
    const { agent, csrfToken } = await authenticatedAgent("STAFF");

    const response = await agent
      .post("/api/v1/admin/blog")
      .set("x-csrf-token", csrfToken)
      .send(validBlog);

    expect(response.status).toBe(403);
  });

  it("validates required article fields and scheduling", async () => {
    const { agent, csrfToken } = await authenticatedAgent();

    const missing = await agent
      .post("/api/v1/admin/blog")
      .set("x-csrf-token", csrfToken)
      .send({ title: "Too short" });
    expect(missing.status).toBe(422);
    expect(missing.body.error.code).toBe("VALIDATION_ERROR");

    const unscheduled = await agent
      .post("/api/v1/admin/blog")
      .set("x-csrf-token", csrfToken)
      .send({ ...validBlog, status: "SCHEDULED" });
    expect(unscheduled.status).toBe(422);
    expect(unscheduled.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates a draft with a generated slug, reading time and audit fields", async () => {
    const { agent, csrfToken, admin } = await authenticatedAgent();
    const createSpy = vi.spyOn(BlogModel, "create").mockResolvedValue({
      _id: blogRecord._id,
      ...validBlog,
      slug: "how-to-verify-plots-before-buying",
      readingMinutes: 1,
    } as never);

    const response = await agent
      .post("/api/v1/admin/blog")
      .set("x-csrf-token", csrfToken)
      .send(validBlog);

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      slug: "how-to-verify-plots-before-buying",
      status: "DRAFT",
      id: blogRecord._id.toString(),
    });
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "how-to-verify-plots-before-buying",
        readingMinutes: 1,
        createdBy: admin._id.toString(),
        updatedBy: admin._id.toString(),
      }),
    );
  });

  it("returns a conflict for a duplicate slug", async () => {
    const { agent, csrfToken } = await authenticatedAgent();
    vi.spyOn(BlogModel, "create").mockRejectedValue(
      Object.assign(new Error("duplicate"), { code: 11000 }),
    );

    const response = await agent
      .post("/api/v1/admin/blog")
      .set("x-csrf-token", csrfToken)
      .send(validBlog);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
  });

  it("skips the database write for an unchanged update", async () => {
    const { agent, csrfToken } = await authenticatedAgent();
    vi.spyOn(BlogModel, "findById").mockReturnValue(
      leanQuery({ ...blogRecord, status: "DRAFT" }),
    );
    const updateSpy = vi.spyOn(BlogModel, "findOneAndUpdate");

    const response = await agent
      .patch(`/api/v1/admin/blog/${blogRecord._id.toString()}`)
      .set("x-csrf-token", csrfToken)
      .send({
        title: validBlog.title,
        tags: ["plots"],
        secondaryKeywords: [],
        status: "DRAFT",
        frequency: "CUSTOM",
        internalLinks: [],
        inboundLinks: [],
        externalLinks: [],
      });

    expect(response.status).toBe(200);
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it("updates only the supplied title without resetting omitted fields", async () => {
    const { response, updateSpy } = await patchBlog({ title: "Updated plot verification guide" });

    expect(response.status).toBe(200);
    const update = updateSpy.mock.calls[0]?.[1] as {
      $set: Record<string, unknown>;
      $unset?: Record<string, 1>;
    };
    expect(update.$set).toMatchObject({ title: "Updated plot verification guide" });
    expect(update.$set).not.toHaveProperty("tags");
    expect(update.$set).not.toHaveProperty("status");
    expect(update.$set).not.toHaveProperty("frequency");
    expect(update.$set).not.toHaveProperty("secondaryKeywords");
    expect(update.$set).not.toHaveProperty("internalLinks");
    expect(update.$set).not.toHaveProperty("inboundLinks");
    expect(update.$set).not.toHaveProperty("externalLinks");
    expect(update.$set).not.toHaveProperty("coverImage");
    expect(update.$unset).toBeUndefined();
  });

  it("updates only the supplied SEO description", async () => {
    const { response, updateSpy } = await patchBlog({
      metaDescription: "A refreshed description for the plot verification guide.",
    });

    expect(response.status).toBe(200);
    const update = updateSpy.mock.calls[0]?.[1] as { $set: Record<string, unknown> };
    expect(update.$set).toEqual(
      expect.objectContaining({
        metaDescription: "A refreshed description for the plot verification guide.",
      }),
    );
    expect(update.$set).not.toHaveProperty("title");
    expect(update.$set).not.toHaveProperty("content");
    expect(update.$set).not.toHaveProperty("internalLinks");
  });

  it("updates internal links without changing external links", async () => {
    const internalLinks = [
      { targetUrl: "/plots", anchorText: "View plots", status: "APPLIED" },
    ];
    const { response, updateSpy } = await patchBlog({ internalLinks });

    expect(response.status).toBe(200);
    const update = updateSpy.mock.calls[0]?.[1] as { $set: Record<string, unknown> };
    expect(update.$set).toEqual(expect.objectContaining({ internalLinks }));
    expect(update.$set).not.toHaveProperty("externalLinks");
    expect(update.$set).not.toHaveProperty("inboundLinks");
  });

  it("updates external links without changing internal links", async () => {
    const externalLinks = [
      {
        url: "https://example.com/plot-guide",
        anchorText: "Independent plot guide",
        status: "APPLIED",
        trusted: false,
      },
    ];
    const { response, updateSpy } = await patchBlog({ externalLinks });

    expect(response.status).toBe(200);
    const update = updateSpy.mock.calls[0]?.[1] as { $set: Record<string, unknown> };
    expect(update.$set).toEqual(expect.objectContaining({ externalLinks }));
    expect(update.$set).not.toHaveProperty("internalLinks");
    expect(update.$set).not.toHaveProperty("inboundLinks");
  });

  it("clears only explicitly cleared optional fields", async () => {
    const { response, updateSpy } = await patchBlog({ seoTitle: null });

    expect(response.status).toBe(200);
    const update = updateSpy.mock.calls[0]?.[1] as {
      $set: Record<string, unknown>;
      $unset: Record<string, 1>;
    };
    expect(update.$set).not.toHaveProperty("seoTitle");
    expect(update.$set).not.toHaveProperty("title");
    expect(update.$unset).toEqual({ seoTitle: 1 });
  });

  it("rejects clearing required fields", async () => {
    const { response, updateSpy } = await patchBlog({ title: null });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it("clears scheduledFor when a direct update publishes the article", async () => {
    const scheduledFor = new Date("2026-02-01T09:00:00.000Z");
    const { response, updateSpy } = await patchBlog({ status: "PUBLISHED" }, {
      ...blogRecord,
      status: "SCHEDULED",
      scheduledFor,
      publishedAt: undefined,
    });

    expect(response.status).toBe(200);
    const update = updateSpy.mock.calls[0]?.[1] as {
      $set: Record<string, unknown>;
      $unset: Record<string, 1>;
    };
    expect(update.$set).toMatchObject({ status: "PUBLISHED" });
    expect(update.$set).not.toHaveProperty("scheduledFor");
    expect(update.$unset).toEqual({ scheduledFor: 1 });
  });

  it("publishes an article and clears any scheduled date", async () => {
    const { agent, csrfToken } = await authenticatedAgent(); vi.spyOn(BlogModel, "findById").mockReturnValue(
      leanQuery({ ...blogRecord, status: "SCHEDULED", publishedAt: undefined }),
    );
    const updateSpy = vi.spyOn(BlogModel, "findOneAndUpdate").mockReturnValue(
      leanQuery({ ...blogRecord, status: "PUBLISHED" }),
    );

    const response = await agent
      .post(`/api/v1/admin/blog/${blogRecord._id.toString()}/publish`)
      .set("x-csrf-token", csrfToken);

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("PUBLISHED");
    expect(updateSpy).toHaveBeenCalledWith(
      { _id: blogRecord._id.toString() },
      expect.objectContaining({
        $set: expect.objectContaining({ status: "PUBLISHED" }),
        $unset: { scheduledFor: 1 },
      }),
      expect.objectContaining({ new: true }),
    );
  });

  it("hard deletes an article", async () => {
    const { agent, csrfToken } = await authenticatedAgent(); vi.spyOn(BlogModel, "findById").mockReturnValue(execQuery(blogRecord));
    const deleteSpy = vi
      .spyOn(BlogModel, "findByIdAndDelete")
      .mockReturnValue(execQuery(blogRecord));

    const response = await agent
      .delete(`/api/v1/admin/blog/${blogRecord._id.toString()}`)
      .set("x-csrf-token", csrfToken);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ id: blogRecord._id.toString(), deleted: true });
    expect(deleteSpy).toHaveBeenCalledWith(blogRecord._id.toString());
  });
});

describe("blog public API", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lists only publicly visible articles in the public shape", async () => {
    const findSpy = vi.spyOn(BlogModel, "find").mockReturnValue(leanQuery([blogRecord]));
    vi.spyOn(BlogModel, "countDocuments").mockReturnValue(execQuery(1));

    const response = await request(app).get("/api/v1/public/blog?limit=12&category=Buying%20guides");

    expect(response.status).toBe(200);
    expect(response.body.data.items[0]).toMatchObject({
      slug: "how-to-verify-plots-before-buying",
      title: validBlog.title,
      category: "Buying guides",
      publishedAt: "2026-01-10T00:00:00.000Z",
    });
    expect(response.body.data.items[0]).not.toHaveProperty("focusKeyword");
    expect(response.body.pagination).toMatchObject({ total: 1, page: 1, limit: 12 });
    expect(response.headers["cache-control"]).toContain("s-maxage=300");
    expect(findSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        $or: expect.arrayContaining([
          expect.objectContaining({ status: "PUBLISHED" }),
          expect.objectContaining({ status: "SCHEDULED" }),
        ]),
      }),
    );
  });

  it("returns a published article by slug and hides unpublished articles", async () => {
    const findSpy = vi.spyOn(BlogModel, "findOne");
    findSpy.mockReturnValueOnce(leanQuery(blogRecord));

    const found = await request(app).get("/api/v1/public/blog/how-to-verify-plots-before-buying");
    expect(found.status).toBe(200);
    expect(found.body.data.slug).toBe("how-to-verify-plots-before-buying");

    findSpy.mockReturnValueOnce(leanQuery(null));
    const hidden = await request(app).get("/api/v1/public/blog/draft-article");
    expect(hidden.status).toBe(404);
    expect(hidden.body.error.code).toBe("NOT_FOUND");
  });

  it("lists published categories without empty values", async () => {
    vi.spyOn(BlogModel, "distinct").mockReturnValue(
      execQuery(["Selling guides", "Buying guides", ""]),
    );

    const response = await request(app).get("/api/v1/public/blog/categories");

    expect(response.status).toBe(200);
    expect(response.body.data.items).toEqual(["Buying guides", "Selling guides"]);
  });
});
