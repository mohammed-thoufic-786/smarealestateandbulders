import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AdminApiError,
  adminApi,
  readCsrfCookie,
  uploadToCloudinary,
  type SignedUploadResponse,
} from "@/lib/admin-api";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("admin API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reads the CSRF token from the browser cookie", () => {
    expect(readCsrfCookie("theme=dark; sma.csrf=abc%20123; other=x")).toBe("abc 123");
    expect(readCsrfCookie("theme=dark")).toBe("");
  });

  it("sends cookies and CSRF on login", async () => {
    vi.stubGlobal("document", { cookie: "sma.csrf=csrf-token" });
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        success: true,
        data: { admin: { id: "1", name: "Admin", email: "admin@example.com", role: "ADMIN" } },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const admin = await adminApi.login("admin@example.com", "StrongPassword123!");

    expect(admin.email).toBe("admin@example.com");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(url).toBe("/api/v1/auth/login");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
    expect(headers.get("x-csrf-token")).toBe("csrf-token");
    expect(headers.get("content-type")).toContain("application/json");
  });

  it("calls the dashboard endpoint with the session cookie", async () => {
    vi.stubGlobal("document", { cookie: "" });
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        success: true,
        data: {
          properties: { total: 1, published: 1, draft: 0, archived: 0 },
          enquiries: { total: 2, new: 1 },
          leads: { total: 3, new: 2 },
          recentActivity: [],
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const summary = await adminApi.dashboard();

    expect(summary.properties.total).toBe(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(url).toBe("/api/v1/admin/dashboard");
    expect(init.credentials).toBe("include");
    expect(headers.get("x-csrf-token")).toBeNull();
  });

  it("surfaces backend error messages and status codes", async () => {
    vi.stubGlobal("document", { cookie: "sma.csrf=csrf-token" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            success: false,
            error: { code: "UNAUTHORIZED", message: "Invalid email or password" },
          },
          401,
        ),
      ),
    );

    await expect(adminApi.login("admin@example.com", "wrong")).rejects.toMatchObject({
      name: "AdminApiError",
      status: 401,
      code: "UNAUTHORIZED",
      message: "Invalid email or password",
    });
    expect(AdminApiError).toBeDefined();
  });

  it("creates properties through the protected admin API", async () => {
    vi.stubGlobal("document", { cookie: "sma.csrf=csrf-token" });
    const fetchMock = vi.fn(async () =>
      jsonResponse({ success: true, data: { id: "property-1", title: "Test property" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const created = await adminApi.createProperty({ title: "Test property", price: 1000 });

    expect(created.id).toBe("property-1");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/v1/admin/properties");
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("x-csrf-token")).toBe("csrf-token");
    expect(JSON.parse(String(init.body))).toEqual({ title: "Test property", price: 1000 });
  });

  it("builds filtered list queries", async () => {
    vi.stubGlobal("document", { cookie: "" });
    const fetchMock = vi.fn(async () =>
      jsonResponse({ success: true, data: { items: [] }, pagination: { total: 0, page: 1, limit: 50, totalPages: 1 } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await adminApi.listLeads({ q: "Ravi", status: "NEW" });

    const [url] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("limit=50");
    expect(url).toContain("q=Ravi");
    expect(url).toContain("status=NEW");
  });

  it("requests paginated blog lists with the default page size", async () => {
    vi.stubGlobal("document", { cookie: "" });
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        success: true,
        data: { items: [] },
        pagination: { total: 0, page: 2, limit: 20, totalPages: 0 },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await adminApi.listBlogs({ page: 2, status: "PUBLISHED", frequency: "WEEKLY", q: "plot" });

    const [url] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("limit=20");
    expect(url).toContain("page=2");
    expect(url).toContain("status=PUBLISHED");
    expect(url).toContain("frequency=WEEKLY");
    expect(url).toContain("q=plot");
    expect(url).not.toContain("limit=100");
  });

  it("posts signed upload fields directly to Cloudinary", async () => {
    const signed: SignedUploadResponse = {
      signature: "signature",
      timestamp: 1700000000,
      folder: "sma-real-estates/properties",
      publicId: "plot-photo",
      fullPublicId: "sma-real-estates/properties/plot-photo",
      overwrite: false,
      cloudName: "test-cloud",
      apiKey: "test-key",
      allowedFormats: ["jpg", "jpeg", "png", "webp"],
      maxFileSizeBytes: 10_485_760,
      uploadUrl: "https://api.cloudinary.com/v1_1/test-cloud/image/upload",
    };
    const file = new File(["image"], "plot.jpg", { type: "image/jpeg" });
    const fetchMock = vi.fn(async () =>
      jsonResponse({ public_id: signed.fullPublicId, secure_url: "https://res.cloudinary.com/test-cloud/image/upload/plot.jpg" }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadToCloudinary(file, signed);

    expect(result.public_id).toBe(signed.fullPublicId);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const form = init.body as FormData;
    expect(url).toBe(signed.uploadUrl);
    expect(init.method).toBe("POST");
    expect(form.get("allowed_formats")).toBe("jpg,jpeg,png,webp");
    expect(form.get("api_key")).toBe("test-key");
    expect(form.get("public_id")).toBe("plot-photo");
    expect(form.get("signature")).toBe("signature");
    expect(form.get("file")).toBeInstanceOf(File);
  });
});
