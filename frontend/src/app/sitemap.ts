import type { MetadataRoute } from "next";
import { listAllPublishedBlogs } from "@/lib/data/blog-repository";
import { SERVICE_LOCATIONS } from "@/lib/data/locations";
import { PROPERTY_TYPE_PAGES } from "@/lib/data/property-types";
import { listPublishedProperties } from "@/lib/data/repository";
import { SITE } from "@/lib/site";

const STATIC_ROUTES = ["/", "/buy", "/locations", "/blog", "/about", "/contact", "/faq", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.url.replace(/\/$/, "");
  const publishedProperties = (await listPublishedProperties()).filter((p) => Boolean(p.slug));
  const publishedBlogs = await listAllPublishedBlogs();
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  function addEntry(path: string): void {
    const url = `${base}${path}`;
    if (seen.has(url)) return;
    seen.add(url);
    entries.push({ url });
  }

  for (const path of STATIC_ROUTES) addEntry(path);
  for (const property of publishedProperties) addEntry(`/property/${property.slug}`);
  for (const blog of publishedBlogs) if (blog.slug) addEntry(`/blog/${blog.slug}`);
  for (const location of SERVICE_LOCATIONS) addEntry(`/locations/${location.slug}`);
  for (const type of PROPERTY_TYPE_PAGES) addEntry(`/buy/type/${type.slug}`);

  return entries;
}