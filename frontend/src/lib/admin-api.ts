const API_BASE = "/api/v1";
const CSRF_COOKIE_NAME = "sma.csrf";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN" | "STAFF";
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiEnvelope<T> {
  success: true;
  data: T;
  requestId?: string;
  pagination?: Pagination;
}

export type AdminRecord = Record<string, unknown>;

export interface DashboardSummary {
  properties: { total: number; published: number; draft: number; archived: number };
  enquiries: { total: number; new: number };
  leads: { total: number; new: number };
  siteVisits?: { total: number; requested: number };
  recentActivity: AdminRecord[];
}

export interface AdminListResult {
  items: AdminRecord[];
  pagination?: Pagination;
}

export type AdminPayload = Record<string, unknown>;

export type AdminQuery = Record<string, string | number | boolean | undefined | null>;

export interface SignedUploadResponse {
  signature: string;
  timestamp: number;
  folder: string;
  publicId: string;
  fullPublicId: string;
  overwrite: boolean;
  cloudName: string;
  apiKey: string;
  allowedFormats: string[];
  maxFileSizeBytes: number;
  uploadUrl: string;
}

export interface CloudinaryUploadResult {
  public_id: string;
  secure_url: string;
  url?: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
}

export interface UploadListResult {
  items: AdminRecord[];
  nextCursor?: string;
}

export class AdminApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
    this.code = code;
  }
}

export function readCsrfCookie(cookieHeader: string): string {
  const prefix = `${CSRF_COOKIE_NAME}=`;
  const entry = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix));
  if (!entry) return "";
  const value = entry.slice(prefix.length);
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function cookieHeader(): string {
  return typeof document === "undefined" ? "" : document.cookie;
}

export async function ensureCsrfToken(): Promise<string> {
  const existing = readCsrfCookie(cookieHeader());
  if (existing) return existing;

  const response = await fetch(`${API_BASE}/auth/csrf`, {
    credentials: "include",
    cache: "no-store",
  });
  const envelope = await parseEnvelope<{ csrfToken: string }>(response);
  return envelope.data.csrfToken;
}

async function parseEnvelope<T>(response: Response): Promise<ApiEnvelope<T>> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new AdminApiError("The server returned an invalid response.", response.status);
  }

  if (!response.ok) {
    const error = (payload as { error?: { code?: string; message?: string } } | null)?.error;
    throw new AdminApiError(
      error?.message ?? "The request could not be completed.",
      response.status,
      error?.code,
    );
  }

  const envelope = payload as Partial<ApiEnvelope<T>> | null;
  if (!envelope || envelope.success !== true) {
    throw new AdminApiError("The server returned an unexpected response.", response.status);
  }
  return envelope as ApiEnvelope<T>;
}

async function requestEnvelope<T>(
  path: string,
  init: RequestInit = {},
): Promise<ApiEnvelope<T>> {
  const method = (init.method ?? "GET").toUpperCase();
  const isMutation = !["GET", "HEAD", "OPTIONS"].includes(method);
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (isMutation) {
    headers.set("x-csrf-token", await ensureCsrfToken());
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    method,
    headers,
    credentials: "include",
    cache: "no-store",
  });
  return parseEnvelope<T>(response);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  return (await requestEnvelope<T>(path, init)).data;
}

function buildQuery(query: AdminQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

export async function uploadToCloudinary(
  file: File,
  signed: SignedUploadResponse,
): Promise<CloudinaryUploadResult> {
  const form = new FormData();
  form.append("allowed_formats", signed.allowedFormats.join(","));
  form.append("api_key", signed.apiKey);
  form.append("folder", signed.folder);
  form.append("overwrite", String(signed.overwrite));
  form.append("public_id", signed.publicId);
  form.append("signature", signed.signature);
  form.append("timestamp", String(signed.timestamp));
  form.append("file", file);

  const response = await fetch(signed.uploadUrl, { method: "POST", body: form });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = (payload as { error?: { message?: string } } | null)?.error?.message;
    throw new AdminApiError(message ?? "Upload failed.", response.status);
  }

  const result = payload as Partial<CloudinaryUploadResult> | null;
  if (!result?.public_id || !result.secure_url) {
    throw new AdminApiError("Cloudinary returned an invalid response.", response.status);
  }
  return result as CloudinaryUploadResult;
}

export const adminApi = {
  async login(email: string, password: string): Promise<AdminUser> {
    const result = await request<{ admin: AdminUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    return result.admin;
  },

  async me(): Promise<AdminUser> {
    const result = await request<{ admin: AdminUser }>("/auth/me");
    return result.admin;
  },

  async logout(): Promise<void> {
    await request<{ loggedOut: boolean }>("/auth/logout", { method: "POST" });
  },

  async dashboard(): Promise<DashboardSummary> {
    return request<DashboardSummary>("/admin/dashboard");
  },

  async properties(): Promise<AdminListResult> {
    const envelope = await requestEnvelope<{ items: AdminRecord[] }>(
      "/admin/properties?limit=5&sortBy=createdAt&sortOrder=desc",
    );
    return { items: envelope.data.items, pagination: envelope.pagination };
  },

  async leads(): Promise<AdminListResult> {
    const envelope = await requestEnvelope<{ items: AdminRecord[] }>(
      "/admin/leads?limit=5&sortBy=createdAt&sortOrder=desc",
    );
    return { items: envelope.data.items, pagination: envelope.pagination };
  },

  async enquiries(): Promise<AdminListResult> {
    const envelope = await requestEnvelope<{ items: AdminRecord[] }>(
      "/admin/enquiries?limit=5&sortBy=createdAt&sortOrder=desc",
    );
    return { items: envelope.data.items, pagination: envelope.pagination };
  },

  async siteVisits(): Promise<AdminListResult> {
    const envelope = await requestEnvelope<{ items: AdminRecord[] }>(
      "/admin/site-visits?limit=5&sortBy=createdAt&sortOrder=desc",
    );
    return { items: envelope.data.items, pagination: envelope.pagination };
  },

  async listProperties(query: AdminQuery = {}): Promise<AdminListResult> {
    const envelope = await requestEnvelope<{ items: AdminRecord[] }>(
      `/admin/properties${buildQuery({ limit: 50, sortBy: "createdAt", sortOrder: "desc", ...query })}`,
    );
    return { items: envelope.data.items, pagination: envelope.pagination };
  },

  async getProperty(id: string): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/properties/${encodeURIComponent(id)}`);
  },

  async createProperty(payload: AdminPayload): Promise<AdminRecord> {
    return request<AdminRecord>("/admin/properties", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async updateProperty(id: string, payload: AdminPayload): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/properties/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async archiveProperty(id: string): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/properties/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  async listLeads(query: AdminQuery = {}): Promise<AdminListResult> {
    const envelope = await requestEnvelope<{ items: AdminRecord[] }>(
      `/admin/leads${buildQuery({ limit: 50, sortBy: "createdAt", sortOrder: "desc", ...query })}`,
    );
    return { items: envelope.data.items, pagination: envelope.pagination };
  },

  async getLead(id: string): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/leads/${encodeURIComponent(id)}`);
  },

  async updateLead(id: string, payload: AdminPayload): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/leads/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async listEnquiries(query: AdminQuery = {}): Promise<AdminListResult> {
    const envelope = await requestEnvelope<{ items: AdminRecord[] }>(
      `/admin/enquiries${buildQuery({ limit: 50, sortBy: "createdAt", sortOrder: "desc", ...query })}`,
    );
    return { items: envelope.data.items, pagination: envelope.pagination };
  },

  async getEnquiry(id: string): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/enquiries/${encodeURIComponent(id)}`);
  },

  async updateEnquiry(id: string, payload: AdminPayload): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/enquiries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async listSiteVisits(query: AdminQuery = {}): Promise<AdminListResult> {
    const envelope = await requestEnvelope<{ items: AdminRecord[] }>(
      `/admin/site-visits${buildQuery({ limit: 50, sortBy: "createdAt", sortOrder: "desc", ...query })}`,
    );
    return { items: envelope.data.items, pagination: envelope.pagination };
  },

  async getSiteVisit(id: string): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/site-visits/${encodeURIComponent(id)}`);
  },

  async updateSiteVisit(id: string, payload: AdminPayload): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/site-visits/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async signUpload(file: File): Promise<SignedUploadResponse> {
    return request<SignedUploadResponse>("/admin/uploads/sign", {
      method: "POST",
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      }),
    });
  },

  async listUploads(nextCursor?: string): Promise<UploadListResult> {
    return request<UploadListResult>(
      `/admin/uploads${buildQuery({ maxResults: 50, nextCursor })}`,
    );
  },

  async deleteUpload(publicId: string): Promise<AdminRecord> {
    return request<AdminRecord>("/admin/uploads", {
      method: "DELETE",
      body: JSON.stringify({ publicId }),
    });
  },

  async listBlogs(query: AdminQuery = {}): Promise<AdminListResult> {
    const envelope = await requestEnvelope<{ items: AdminRecord[] }>(
      `/admin/blog${buildQuery({ limit: 20, sortBy: "createdAt", sortOrder: "desc", ...query })}`,
    );
    return { items: envelope.data.items, pagination: envelope.pagination };
  },

  async getBlog(id: string): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/blog/${encodeURIComponent(id)}`);
  },

  async createBlog(payload: AdminPayload): Promise<AdminRecord> {
    return request<AdminRecord>("/admin/blog", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async updateBlog(id: string, payload: AdminPayload): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/blog/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async publishBlog(id: string): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/blog/${encodeURIComponent(id)}/publish`, {
      method: "POST",
    });
  },

  async unpublishBlog(id: string): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/blog/${encodeURIComponent(id)}/unpublish`, {
      method: "POST",
    });
  },

  async archiveBlog(id: string): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/blog/${encodeURIComponent(id)}/archive`, {
      method: "POST",
    });
  },

  async deleteBlog(id: string): Promise<AdminRecord> {
    return request<AdminRecord>(`/admin/blog/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
