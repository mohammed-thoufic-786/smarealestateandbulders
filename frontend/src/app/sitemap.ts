import type { MetadataRoute } from "next";
import { listAllPublishedBlogs } from "@/lib/data/blog-repository";
import { SERVICE_LOCATIONS } from "@/lib/data/locations";
import { PROPERTY_TYPE_PAGES } from "@/lib/data/property-types";
import { listPublishedProperties } from "@/lib/data/repository";
import { SITE } from "@/lib/site";

const STATIC_ROUTES = ["/", "/buy", "/locations", "/blog", "/about", "/contact", "/faq", "/privacy", "/terms"];

function toLastModified(value: unknown): Date | undefined {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function latestDate(values: Array<unknown>): Date | undefined {
  let latest: Date | undefined;
  for (const value of values) {
    const date = toLastModified(value);
    if (!date) continue;
    if (!latest || date.getTime() > latest.getTime()) latest = date;
  }
  return latest;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.url.replace(/\/$/, "");
  const publishedProperties = (await listPublishedProperties()).filter((p) => Boolean(p.slug));
  const publishedBlogs = await listAllPublishedBlogs();
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  function addEntry(path: string, lastModified?: Date): void {
    const url = `${base}${path}`;
    if (seen.has(url)) return;
    seen.add(url);
    entries.push(lastModified ? { url, lastModified } : { url });
  }

  for (const path of STATIC_ROUTES) addEntry(path);

  for (const property of publishedProperties) {
    addEntry(`/property/${property.slug}`, toLastModified(property.updatedAt));
  }

  for (const blog of publishedBlogs) {
    if (!blog.slug) continue;
    addEntry(`/blog/${blog.slug}`, toLastModified(blog.updatedAt));
  }

  for (const location of SERVICE_LOCATIONS) {
    const locationProperties = publishedProperties.filter((property) =>
      location.propertySlugs.includes(property.slug),
    );
    addEntry(`/locations/${location.slug}`, latestDate(locationProperties.map((p) => p.updatedAt)));
  }

  for (const type of PROPERTY_TYPE_PAGES) {
    const typeProperties = publishedProperties.filter((property) => property.category === type.category);
    addEntry(`/buy/type/${type.slug}`, latestDate(typeProperties.map((p) => p.updatedAt)));
  }

  return entries;
}