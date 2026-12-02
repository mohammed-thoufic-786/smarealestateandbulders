import type { BlogPost, BlogQuery, Paginated, Property, PropertyQuery } from "@/lib/types";

const backendApiUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  process.env.BACKEND_API_URL ??
  "http://localhost:5000"
).replace(/\/$/, "");

interface SuccessEnvelope<T> {
  success: true;
  data: T;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  requestId?: string;
}

function appendParam(params: URLSearchParams, key: string, value: unknown): void {
  if (value === undefined || value === null || value === "") return;
  if (Array.isArray(value)) {
    for (const item of value) appendParam(params, key, item);
    return;
  }
  params.set(key, String(value));
}

function propertyQueryParams(query: PropertyQuery): URLSearchParams {
  const params = new URLSearchParams();
  appendParam(params, "q", query.q);
  appendParam(params, "category", query.category);
  appendParam(params, "categories", query.categories);
  appendParam(params, "listingType", query.listingType);
  appendParam(params, "city", query.city);
  appendParam(params, "district", query.district);
  appendParam(params, "area", query.area);
  appendParam(params, "minPrice", query.minPrice);
  appendParam(params, "maxPrice", query.maxPrice);
  appendParam(params, "minArea", query.minArea);
  appendParam(params, "maxArea", query.maxArea);
  appendParam(params, "bedrooms", query.bedrooms);
  appendParam(params, "bathrooms", query.bathrooms);
  appendParam(params, "facing", query.facing);
  appendParam(params, "amenities", query.amenities);
  appendParam(params, "featured", query.featured === undefined ? undefined : String(query.featured));
  appendParam(params, "verified", query.verified === undefined ? undefined : String(query.verified));
  appendParam(params, "sort", query.sort ?? "recent");
  appendParam(params, "page", query.page ?? 1);
  appendParam(params, "limit", query.limit ?? 9);
  return params;
}

async function publicFetch<T>(
  path: string,
  tags: string[] = ["properties"],
): Promise<SuccessEnvelope<T> | null> {
  try {
    const response = await fetch(`${backendApiUrl}/api/v1/public${path}`, {
      next: { revalidate: 300, tags },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as SuccessEnvelope<T>;
    return payload.success ? payload : null;
  } catch {
    return null;
  }
}

export async function fetchPublicProperties(
  query: PropertyQuery = {},
): Promise<Paginated<Property> | null> {
  const params = propertyQueryParams(query);
  const payload = await publicFetch<{ items: Property[] }>(`/properties?${params.toString()}`);
  if (!payload || !Array.isArray(payload.data?.items)) return null;

  const pagination = payload.pagination;
  return {
    items: payload.data.items,
    total: pagination?.total ?? payload.data.items.length,
    page: pagination?.page ?? Math.max(1, query.page ?? 1),
    limit: pagination?.limit ?? Math.max(1, query.limit ?? 9),
    pages: pagination?.totalPages ?? 1,
  };
}

export async function fetchPublicProperty(slug: string): Promise<Property | null> {
  const payload = await publicFetch<Property>(`/properties/${encodeURIComponent(slug)}`, [
    "properties",
    `property:${slug}`,
  ]);
  return payload?.data?.slug ? payload.data : null;
}

export async function fetchAllPublicProperties(): Promise<Property[] | null> {
  const first = await fetchPublicProperties({ page: 1, limit: 100, sort: "recent" });
  if (!first) return null;
  if (first.total <= first.items.length) return first.items;

  const pages = Math.min(100, Math.ceil(first.total / first.limit));
  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, index) =>
      fetchPublicProperties({ page: index + 2, limit: 100, sort: "recent" }),
    ),
  );
  return [first, ...rest].flatMap((result) => result?.items ?? []);
}

function blogQueryParams(query: BlogQuery): URLSearchParams {
  const params = new URLSearchParams();
  appendParam(params, "q", query.q);
  appendParam(params, "category", query.category);
  appendParam(params, "tag", query.tag);
  appendParam(params, "page", query.page ?? 1);
  appendParam(params, "limit", query.limit ?? 12);
  return params;
}

export async function fetchPublicBlogs(
  query: BlogQuery = {},
): Promise<Paginated<BlogPost> | null> {
  const params = blogQueryParams(query);
  const payload = await publicFetch<{ items: BlogPost[] }>(`/blog?${params.toString()}`, ["blogs"]);
  if (!payload || !Array.isArray(payload.data?.items)) return null;

  const pagination = payload.pagination;
  return {
    items: payload.data.items,
    total: pagination?.total ?? payload.data.items.length,
    page: pagination?.page ?? Math.max(1, query.page ?? 1),
    limit: pagination?.limit ?? Math.max(1, query.limit ?? 12),
    pages: pagination?.totalPages ?? 1,
  };
}

export async function fetchPublicBlog(slug: string): Promise<BlogPost | null> {
  const payload = await publicFetch<BlogPost>(`/blog/${encodeURIComponent(slug)}`, [
    "blogs",
    `blog:${slug}`,
  ]);
  return payload?.data?.slug ? payload.data : null;
}

export async function fetchPublicBlogCategories(): Promise<string[]> {
  const payload = await publicFetch<{ items: string[] }>("/blog/categories", ["blogs"]);
  if (!payload || !Array.isArray(payload.data?.items)) return [];
  return payload.data.items.filter((item): item is string => typeof item === "string");
}
