import type { Metadata } from "next";
import { propertyMetaImageAlt, propertySeoApproval } from "./property-approval";
import { SITE } from "./site";
import type { BlogPost, Property } from "./types";

const DEFAULT_OG_IMAGE = "/og-home.jpg";
const DEFAULT_OG_IMAGE_ALT = "SMA Real Estate & Builders — plots and villas in Tamil Nadu";
const BRAND_SUFFIX = "SMA Real Estate & Builders";
export const HOME_TITLE = "Plots & Villas in Villupuram & Salem | SMA Real Estate & Builders";

export const HOME_DESCRIPTION = `Official plots, villas and land enquiries in Villupuram, Salem and across Tamil Nadu. Document-first process. Call us on ${SITE.displayPhone}.`;

export interface MetaImage {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}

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

export function metaPath(path: string): string {
  const value = path.startsWith("/") ? path : `/${path}`;
  return value === "/" ? "/" : value.replace(/\/+$/, "");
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
  const resolvedCanonical = canonical === undefined ? metaPath(path) : canonical;
  const trimmed = trimAtWordBoundary(description, maxDescription);
  const resolvedTitle = absoluteTitle ?? `${title} | ${BRAND_SUFFIX}`;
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
            ? {
                publishedTime,
                modifiedTime,
                authors,
              }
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

export function propertyTitle(property: Property): string {
  const { locality } = propertyPlace(property);
  return trimAtWordBoundary(`${property.title} – Plots in ${locality}`, 41);
}

export function propertyDescription(property: Property): string {
  const { locality, district } = propertyPlace(property);
  const approval = propertySeoApproval(property);

  return trimAtWordBoundary(
    `${property.title}: ${approval} in ${locality}, ${district}. View the original layout plan, brochure and enquire on WhatsApp.`,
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
    title: propertyTitle(property),
    description: propertyDescription(property),
    path: `/property/${property.slug}`,
    image,
    maxDescription: 155,
  });
}

export function blogTitle(blog: BlogPost): string {
  return trimAtWordBoundary(blog.seoTitle || blog.title, 68);
}

export function blogDescription(blog: BlogPost): string {
  return trimAtWordBoundary(blog.metaDescription || blog.summary, 158);
}

export function blogMetadata(blog: BlogPost): Metadata {
  const image: MetaImage = blog.coverImage?.url
    ? { url: blog.coverImage.url, alt: blog.coverImage.alt || blog.title }
    : { url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: DEFAULT_OG_IMAGE_ALT };

  const metadata = pageMetadata({
    title: blogTitle(blog),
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
