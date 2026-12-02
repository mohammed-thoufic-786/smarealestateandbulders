import type { BlogPost, BlogQuery, Paginated } from "../types";
import {
  fetchPublicBlog,
  fetchPublicBlogCategories,
  fetchPublicBlogs,
} from "../public-data";

export async function listBlogs(query: BlogQuery = {}): Promise<Paginated<BlogPost>> {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(48, Math.max(1, query.limit ?? 12));
  const backend = await fetchPublicBlogs({ ...query, page, limit });
  if (backend) return backend;
  return { items: [], total: 0, page, limit, pages: 1 };
}

export async function getBlogBySlug(slug: string): Promise<BlogPost | null> {
  return (await fetchPublicBlog(slug)) ?? null;
}

export async function listAllPublishedBlogs(): Promise<BlogPost[]> {
  const first = await listBlogs({ page: 1, limit: 48 });
  if (!first.total || first.total <= first.items.length) return first.items;

  const pages = Math.min(100, Math.ceil(first.total / first.limit));
  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, index) =>
      listBlogs({ page: index + 2, limit: 48 }),
    ),
  );
  return [first, ...rest].flatMap((result) => result.items);
}

export async function getBlogCategories(): Promise<string[]> {
  return (await fetchPublicBlogCategories()) ?? [];
}

export async function getRelatedBlogs(blog: BlogPost, limit = 3): Promise<BlogPost[]> {
  const result = await listBlogs({ category: blog.category, limit: limit + 1 });
  const sameCategory = result.items.filter((item) => item.slug !== blog.slug);

  if (sameCategory.length >= limit) return sameCategory.slice(0, limit);

  const fallback = await listBlogs({ limit: limit + 1 });
  const merged = [...sameCategory];
  for (const item of fallback.items) {
    if (item.slug === blog.slug || merged.some((existing) => existing.slug === item.slug)) continue;
    merged.push(item);
    if (merged.length >= limit) break;
  }
  return merged.slice(0, limit);
}
