import type { MetadataRoute } from "next";
import { listAllPublishedBlogs } from "@/lib/data/blog-repository";
import { SERVICE_LOCATIONS } from "@/lib/data/locations";
import { PROPERTY_TYPE_PAGES } from "@/lib/data/property-types";
import { listPublishedProperties } from "@/lib/data/repository";
import { SITE } from "@/lib/site";
import type { Property } from "@/lib/types";

const STATIC_ROUTES = [
  "/",
  "/buy",
  "/locations",
  "/blog",
  "/about",
  "/contact",
  "/faq",
  "/privacy",
  "/terms",
];

function validDate(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function latestUpdatedAt(items: Property[]): Date | undefined {
  const dates = items
    .map((item) => validDate(item.updatedAt))
    .filter((date): date is Date => Boolean(date));
  if (!dates.length) return undefined;
  return new Date(Math.max(...dates.map((date) => date.getTime())));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.url.replace(/\/$/, "");
  const publishedProperties = (await listPublishedProperties()).filter(
    (property) => Boolean(property.slug),
  );
  const publishedBlogs = await listAllPublishedBlogs();
  const propertiesBySlug = new Map(
    publishedProperties.map((property) => [property.slug, property]),
  );
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  function addEntry(path: string, lastModified?: Date): void {
    const url = `${base}${path}`;
    if (seen.has(url)) return;
    seen.add(url);
    entries.push({ url, ...(lastModified ? { lastModified } : {}) });
  }

  for (const path of STATIC_ROUTES) {
    addEntry(path);
  }

  for (const property of publishedProperties) {
    addEntry(`/property/${property.slug}`, validDate(property.updatedAt));
  }

  for (const blog of publishedBlogs) {
    if (!blog.slug) continue;
    addEntry(`/blog/${blog.slug}`, validDate(blog.updatedAt));
  }

  for (const location of SERVICE_LOCATIONS) {
    const properties = location.propertySlugs
      .map((slug) => propertiesBySlug.get(slug))
      .filter((property): property is Property => Boolean(property));
    addEntry(`/locations/${location.slug}`, latestUpdatedAt(properties));
  }

  for (const type of PROPERTY_TYPE_PAGES) {
    const properties = publishedProperties.filter(
      (property) => property.category === type.category && property.listingType === "buy",
    );
    addEntry(`/buy/type/${type.slug}`, latestUpdatedAt(properties));
  }

  return entries;
}
