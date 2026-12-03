import type { Metadata } from "next";
import { propertyMetaImageAlt, propertySeoApproval } from "./property-approval";
import { BRAND_NAME, SITE } from "./site";
import type { BlogPost, Property } from "./types";

const DEFAULT_OG_IMAGE = "/og-home.png";
const DEFAULT_OG_IMAGE_ALT = `${BRAND_NAME} — plots and villas in Tamil Nadu`;
export const BRAND_SUFFIX = BRAND_NAME;
const MAX_PAGE_PART = 30;
export const HOME_PAGE_TITLE = "Plots in Villupuram & Salem";

export function trimAtWordBoundary(value: string, max = 155): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max);
  const boundary = slice.lastIndexOf(" ");
  const text = (boundary > 0 ? slice.slice(0, boundary) : slice)
    .trimEnd()
    .replace(/[,;:.]+$/, "");
  return `${text}…`;
}

export function buildTitle(pagePart: string): string {
  const clean = pagePart.replace(/\s+/g, " ").trim();
  const safe = clean.length <= MAX_PAGE_PART ? clean : trimAtWordBoundary(clean, MAX_PAGE_PART);
  return `${safe} | ${BRAND_SUFFIX}`;
}

export const HOME_TITLE = buildTitle(HOME_PAGE_TITLE);

export const HOME_DESCRIPTION = `Official plots, villas and land enquiries in Villupuram, Salem and across Tamil Nadu by ${BRAND_NAME}. Call ${SITE.displayPhone} for details.`;

export interface MetaImage {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}

export function metaPath(path: string): string {
  const value = path.startsWith("/") ? path : `/${path}`;
  return value === "/" ? "/" : value.replace(/\/+$/, "");
}

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const path = metaPath(pathOrUrl);
  return path === "/" ? SITE.url : `${SITE.url}${path}`;
}

export interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  image?: MetaImage;
  maxDescription?: number;
  absoluteTitle?: string;
  canonical?: string | null;
  robots?: Metadata["robots"];
  socialTitle?: string;
  openGraphType?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
}

export function pageMetadata({
  title,
  description,
  path,
  image = { url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: DEFAULT_OG_IMAGE_ALT },
  maxDescription = 160,
  absoluteTitle,
  canonical,
  robots,
  socialTitle,
  openGraphType = "website",
  publishedTime,
  modifiedTime,
  authors,
}: PageMetaInput): Metadata {
  const resolvedCanonical =
    canonical === undefined ? absoluteUrl(path) : canonical === null ? null : absoluteUrl(canonical);
  const trimmed = trimAtWordBoundary(description, maxDescription);
  const resolvedTitle = absoluteTitle ?? buildTitle(title);
  const social = socialTitle ?? resolvedTitle;

  return {
    title: absoluteTitle ? { absolute: absoluteTitle } : title,
    description: trimmed,
    ...(robots ? { robots } : {}),
    alternates: { canonical: resolvedCanonical },
    openGraph: resolvedCanonical
      ? ({
          type: openGraphType,
          locale: SITE.locale,
          url: resolvedCanonical,
          siteName: SITE.name,
          title: social,
          description: trimmed,
          images: [{ ...image, alt: image.alt ?? DEFAULT_OG_IMAGE_ALT }],
          ...(openGraphType === "article"
            ? { publishedTime, modifiedTime, authors }
            : {}),
        } as Metadata["openGraph"])
      : null,
    twitter: resolvedCanonical
      ? {
          card: "summary_large_image",
          title: social,
          description: trimmed,
          images: [image.url],
        }
      : null,
  };
}

export function propertyPlace(property: Property): { locality: string; district: string } {
  const parts = property.location.shortLocation
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const locality = parts?.[0] ?? property.location.area;
  const district = property.location.district || parts?.[1] || property.location.city;
  return { locality, district };
}

const EXACT_PROPERTY_TITLE_PART: Record<string, string> = {
  "kurunji-garden": "Kurunji Garden, Narasinganur",
  "prestige-garden": "Prestige Garden, Karipatti",
  "kmb-garden": "K.M.B Garden, Omalur",
  "sma-garden": "S.M.A Garden, Orathur",
};

function humanizeSlug(slug: string): string {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function stripMojibake(value: string): string {
  return value
    .replace(/[\u00C2\u00C3\u00E2][\u20AC\u201A\u201E\u2026\u2122\u017E\u0178\u0153\u02DC\u2020\u2021\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014][^\s\w]*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function propertyDisplayTitle(property: Property): string {
  const exact = EXACT_PROPERTY_TITLE_PART[property.slug];
  if (exact) return exact.split(",")[0].trim();
  const raw = stripMojibake(property.title ?? "").replace(/\s+/g, " ").trim();
  if (raw && !/^[-a-z0-9_]+$/.test(raw)) return raw;
  if (raw && raw.includes(" ")) return raw;
  return humanizeSlug(property.slug || raw || "Property");
}

export function propertyTitlePart(property: Property): string {
  if (EXACT_PROPERTY_TITLE_PART[property.slug]) return EXACT_PROPERTY_TITLE_PART[property.slug];
  const { locality } = propertyPlace(property);
  const raw = `${propertyDisplayTitle(property)}, ${locality}`;
  return trimAtWordBoundary(raw, MAX_PAGE_PART);
}

export function propertyTitle(property: Property): string {
  return buildTitle(propertyTitlePart(property));
}

export function propertyDescription(property: Property): string {
  const { locality, district } = propertyPlace(property);
  const approval = propertySeoApproval(property);
  const name = propertyDisplayTitle(property);
  return trimAtWordBoundary(
    `${name} in ${locality}, ${district} by ${BRAND_NAME}. ${approval}. View layout plan, brochure and enquire on WhatsApp.`,
    155,
  );
}

export function propertyMetadata(property: Property): Metadata {
  const cover = property.images.find((image) => image.isCover) ?? property.images[0];
  const fallbackImageAlt = `${property.title}, ${propertyPlace(property).locality}`;
  const image: MetaImage = cover
    ? {
        url: cover.url,
        width: cover.width,
        height: cover.height,
        alt: propertyMetaImageAlt(property, cover.alt, fallbackImageAlt),
      }
    : { url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: DEFAULT_OG_IMAGE_ALT };

  return pageMetadata({
    title: propertyTitlePart(property),
    description: propertyDescription(property),
    path: `/property/${property.slug}`,
    image,
    maxDescription: 155,
  });
}

export function blogTitlePart(blog: BlogPost): string {
  return trimAtWordBoundary(blog.seoTitle || blog.title, MAX_PAGE_PART);
}

export function blogTitle(blog: BlogPost): string {
  return blog.seoTitle || blog.title;
}

export function blogDescription(blog: BlogPost): string {
  const meta = blog.metaDescription?.replace(/\s+/g, " ").trim();
  if (meta) return trimAtWordBoundary(meta, 158);
  const summary = blog.summary?.replace(/\s+/g, " ").trim();
  if (summary) return trimAtWordBoundary(summary, 158);
  return trimAtWordBoundary(`Read property guides and updates from ${BRAND_NAME}.`, 158);
}

export function blogMetadata(blog: BlogPost): Metadata {
  const image: MetaImage = blog.coverImage?.url
    ? { url: blog.coverImage.url, alt: blog.coverImage.alt || blog.title }
    : { url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: DEFAULT_OG_IMAGE_ALT };

  const metadata = pageMetadata({
    title: blogTitlePart(blog),
    description: blogDescription(blog),
    path: `/blog/${blog.slug}`,
    canonical: blog.canonicalUrl || `/blog/${blog.slug}`,
    image,
    socialTitle: blog.ogTitle || undefined,
    openGraphType: "article",
    publishedTime: blog.publishedAt,
    modifiedTime: blog.updatedAt,
    authors: [blog.author],
  });

  return {
    ...metadata,
    keywords: blog.tags.filter(Boolean),
  };
}