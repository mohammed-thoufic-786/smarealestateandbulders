import { blogCitationUrls } from "./blog";
import { SERVICE_LOCATIONS } from "./data/locations";
import type { BlogPost, Property } from "./types";
import { propertyDescription, propertyPlace } from "./seo";
import { founder, SITE } from "./site";

function absolute(path: string): string {
  if (path === "/") return SITE.url;
  return `${SITE.url}/${path.replace(/^\/+|\/+$/g, "")}`;
}

export function siteJsonLd() {
  const organizationId = `${SITE.url}#organization`;

  const realEstateAgent = {
    "@type": "RealEstateAgent",
    "@id": organizationId,
    name: SITE.name,
    url: SITE.url,
    logo: absolute("/brand/sma-logo.png"),
    image: absolute("/brand/sma-logo.png"),
    telephone: SITE.phone,
    email: SITE.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE.address.street,
      addressLocality: SITE.address.city,
      addressRegion: SITE.address.region,
      postalCode: SITE.address.postal,
      addressCountry: SITE.address.country,
    },
    areaServed: SERVICE_LOCATIONS.map((location) => ({
      "@type": "City",
      name: location.name,
    })),
    founder: {
      "@type": "Person",
      name: founder.name,
      jobTitle: founder.role,
    },
    sameAs: [...SITE.sameAs],
  };

  const webSite = {
    "@type": "WebSite",
    "@id": `${SITE.url}#website`,
    name: SITE.name,
    url: SITE.url,
    inLanguage: "en-IN",
    publisher: { "@id": organizationId },
  };

  return {
    "@context": "https://schema.org",
    "@graph": [realEstateAgent, webSite],
  };
}

export function breadcrumbJsonLd(items: { label: string; href?: string }[], path = "/") {
  const trail = [{ label: "Home", href: "/" }, ...items];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${absolute(path)}#breadcrumb`,
    itemListElement: trail.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href && index < trail.length - 1
        ? { item: `${SITE.url}${item.href.startsWith("/") ? item.href : `/${item.href}`}` }
        : {}),
    })),
  };
}

export function faqJsonLd(faqs: { q: string; a: string }[], path = "/faq") {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${absolute(path)}#faq`,
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };
}

export function propertyJsonLd(property: Property) {
  const { locality, district } = propertyPlace(property);
  const coordinates = property.location.coordinates;

  return {
    "@context": "https://schema.org",
    "@type": "Place",
    "@id": absolute(`/property/${property.slug}#property`),
    name: property.title,
    description: propertyDescription(property),
    url: absolute(`/property/${property.slug}`),
    image: property.images.map((image) => absolute(image.url)),
    address: {
      "@type": "PostalAddress",
      addressLocality: locality,
      addressRegion: district,
      addressCountry: "IN",
    },
    ...(coordinates
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: coordinates.lat,
            longitude: coordinates.lng,
          },
        }
      : {}),
  };
}

export function blogPostingJsonLd(blog: BlogPost) {
  const url = absolute(`/blog/${blog.slug}`);
  const organizationId = `${SITE.url}#organization`;
  const isHouseAuthor = !blog.author || blog.author === SITE.name || blog.author === SITE.legalName;
  const author = isHouseAuthor
    ? { "@type": "Organization", "@id": organizationId, name: SITE.name }
    : { "@type": "Person", name: blog.author };
  const citations = [...new Set(blogCitationUrls(blog))].map((value) =>
    value.startsWith("/") ? absolute(value) : value,
  );

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: blog.title,
    description: blog.metaDescription || blog.summary,
    url,
    image: blog.coverImage?.url ? [absolute(blog.coverImage.url)] : [absolute("/og-home.jpg")],
    datePublished: blog.publishedAt,
    dateModified: blog.updatedAt,
    inLanguage: "en-IN",
    articleSection: blog.category,
    keywords: blog.tags.join(", "),
    author,
    publisher: {
      "@type": "Organization",
      "@id": organizationId,
      name: SITE.name,
      logo: {
        "@type": "ImageObject",
        url: absolute("/brand/sma-logo.png"),
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    ...(citations.length ? { citation: citations } : {}),
  };
}
