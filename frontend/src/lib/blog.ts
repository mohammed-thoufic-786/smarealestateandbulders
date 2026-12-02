import type { BlogExternalLink, BlogInternalLink, BlogPost } from "./types";

export interface BlogHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

function slugifyHeading(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function stripMarkdownInline(value: string): string {
  return value
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .trim();
}

export function extractHeadings(content: string): BlogHeading[] {
  const headings: BlogHeading[] = [];
  const used = new Map<string, number>();

  for (const line of content.split(/\r?\n/)) {
    const match = /^(#{1,3})\s+(.+?)\s*#*$/.exec(line.trim());
    if (!match) continue;
    const level = match[1].length >= 3 ? 3 : 2;
    const text = stripMarkdownInline(match[2]);
    if (!text) continue;
    const base = slugifyHeading(text) || "section";
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    headings.push({
      id: count === 0 ? base : `${base}-${count + 1}`,
      text,
      level,
    });
  }

  return headings;
}

export function estimateReadingMinutes(content: string): number {
  const words = stripMarkdownInline(content).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.min(120, Math.ceil(words / 200)));
}

export function formatBlogDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export function formatBlogDateIso(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export function blogPath(slug: string): string {
  return `/blog/${slug}`;
}

const PUBLISHED_LINK_STATUSES = new Set(["APPLIED", "VERIFIED"]);

function isSafeInternalPath(value: string): boolean {
  return (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\") &&
    !value.includes("\\")
  );
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isAllowedBlogImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (isSafeInternalPath(trimmed)) return true;

  try {
    const url = new URL(trimmed);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function trustedInternalLinks(
  blog: Pick<BlogPost, "internalLinks">,
  currentPath?: string,
): BlogInternalLink[] {
  return blog.internalLinks.filter(
    (link) =>
      PUBLISHED_LINK_STATUSES.has(link.status) &&
      isSafeInternalPath(link.targetUrl) &&
      link.targetUrl !== currentPath,
  );
}

export function trustedExternalLinks(
  blog: Pick<BlogPost, "externalLinks">,
): BlogExternalLink[] {
  return blog.externalLinks.filter(
    (link) => PUBLISHED_LINK_STATUSES.has(link.status) && isHttpUrl(link.url),
  );
}

export function blogCitationUrls(blog: BlogPost): string[] {
  const currentPath = blogPath(blog.slug);
  return [
    ...trustedInternalLinks(blog, currentPath).map((link) => link.targetUrl),
    ...trustedExternalLinks(blog).map((link) => link.url),
  ];
}
