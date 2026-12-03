import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Accordion } from "@/components/ui/accordion";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { PropertyCard } from "@/components/property/property-card";
import { buttonVariants } from "@/components/ui/button";
import { getPropertyTypePage, PROPERTY_TYPE_PAGES } from "@/lib/data/property-types";
import { listProperties } from "@/lib/data/repository";
import { pageMetadata } from "@/lib/seo";
import { whatsappLink } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return PROPERTY_TYPE_PAGES.map((type) => ({ slug: type.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const type = getPropertyTypePage(slug);
  if (!type) {
    return pageMetadata({
      title: "Property type not found",
      description: "The requested property type is not available on SMA REALESTATE AND BUILDERS. Browse our active property categories in Tamil Nadu.",
      path: "/buy",
      canonical: null,
      robots: { index: false, follow: false },
    });
  }

  const titleMap: Record<string, string> = {
    "agricultural-land": "Agricultural Land for Sale",
    apartment: "Apartments in Tamil Nadu",
    "commercial-space": "Commercial Space in Tamil Nadu",
    "independent-house": "Independent Houses in TN",
    "residential-plot": "Residential Plots for Sale",
    villa: "Villas in Tamil Nadu",
  };
  const descMap: Record<string, string> = {
    "agricultural-land": "Looking for agricultural land in Tamil Nadu? SMA REALESTATE AND BUILDERS helps with availability, documents, approvals, site visits, and enquiries. Call today.",
    apartment: "Looking for apartments in Tamil Nadu? SMA REALESTATE AND BUILDERS helps with availability, documents, approvals, site visits, and enquiries. Call us today.",
    "commercial-space": "Looking for commercial space in Tamil Nadu? SMA REALESTATE AND BUILDERS helps with availability, documents, approvals, site visits, and enquiries. Call today.",
    "independent-house": "Looking for independent houses in Tamil Nadu? SMA REALESTATE AND BUILDERS helps with availability, documents, approvals, site visits, and enquiries. Call us.",
    "residential-plot": "Looking for residential plots in Tamil Nadu? SMA REALESTATE AND BUILDERS helps with availability, documents, approvals, site visits, and enquiries. Call today.",
    villa: "Looking for villas in Tamil Nadu? SMA REALESTATE AND BUILDERS helps with availability, documents, approvals, site visits, and enquiries. Call us today.",
  };
  const title = titleMap[type.slug] ?? `${type.label} in Tamil Nadu`;
  const description = descMap[type.slug] ?? `Looking for ${type.label.toLowerCase()} in Tamil Nadu? SMA REALESTATE AND BUILDERS helps with availability, documents, approvals, site visits, and enquiries.`;
  return pageMetadata({
    title,
    description,
    path: `/buy/type/${type.slug}`,
    robots: { index: true, follow: true },
  });
}

export default async function PropertyTypePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const type = getPropertyTypePage(slug);
  if (!type) notFound();

  const { items } = await listProperties({
    category: type.category,
    listingType: "buy",
    limit: 48,
  });
  const hasListings = items.length > 0;

  return (
    <div className="bg-cream">
      <PageHeader
        eyebrow="Property type"
        title={hasListings ? `${type.label} for Sale` : `${type.label} enquiries`}
        description={type.intro}
      />

      <div className="container-x py-8 sm:py-14">
        <Breadcrumbs
          items={[
            { label: "Buy", href: "/buy" },
            { label: type.label },
          ]}
          path={`/buy/type/${slug}`}
        />

        <section className="mt-8 max-w-3xl">
          <h2 className="font-display text-reading font-bold text-foreground">
            {hasListings
              ? `Browse ${type.label.toLowerCase()} options`
              : `Ask about ${type.label.toLowerCase()} options`}
          </h2>
          <p className="mt-3 text-pretty text-body leading-relaxed text-muted">{type.intro}</p>
        </section>

        <section className="mt-12" aria-labelledby="type-listings">
          <h2 id="type-listings" className="font-display text-reading font-bold text-foreground">
            Official SMA listings
          </h2>
          {items.length > 0 ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((property) => (
                <PropertyCard key={property._id} property={property} />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-gold/25 bg-surface p-6 text-body leading-relaxed text-muted">
              <p className="font-semibold text-foreground">Coming soon: {type.label} options</p>
              <p className="mt-2">
                We do not currently publish an official {type.label.toLowerCase()} listing on this website. Tell us what you need and SMA REALESTATE AND BUILDERS will share suitable options, document guidance, and next steps.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/contact" className={buttonVariants({ size: "lg" })}>Enquire now <ArrowRight className="h-4 w-4" /></Link>
                <a
                  href={whatsappLink(`Hello SMA REALESTATE AND BUILDERS, I am interested in ${type.label.toLowerCase()} options in Tamil Nadu. Please share the details.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-analytics-location="property_type_empty_state"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp us
                </a>
              </div>
            </div>
          )}
        </section>

        {!hasListings && <PropertyTypeComingSoonContent type={type} />}

        <section className="mt-12">
          <h2 className="font-display text-reading font-bold text-foreground">
            Explore other property types
          </h2>
          <div className="mt-5 flex flex-wrap gap-3">
            {PROPERTY_TYPE_PAGES.filter((item) => item.slug !== type.slug).map((item) => (
              <Link
                key={item.slug}
                href={`/buy/type/${item.slug}`}
                data-analytics-event="select_content"
                data-analytics-content-id="explore_property_type"
                data-analytics-content-name={item.label}
                data-analytics-location="property_type_page"
                className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/buy"
              data-analytics-event="select_content"
              data-analytics-content-id="view_properties"
              data-analytics-location="property_type_page"
              className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold"
            >
              All properties <ArrowRight className="ml-1 inline r-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}


type TypePage = (typeof PROPERTY_TYPE_PAGES)[number];

function PropertyTypeComingSoonContent({ type }: { type: TypePage }) {
  const label = type.label.toLowerCase();
  return (
    <>
      <section className="mt-12 max-w-3xl">
        <h2 className="font-display text-heading font-bold text-foreground">{type.label} in Tamil Nadu</h2>
        <p className="mt-4 text-body leading-relaxed text-muted">{type.label} buyers in Tamil Nadu often look for clear documentation, practical location advantages, and honest guidance before making a decision. SMA REALESTATE AND BUILDERS helps customers understand what to check when evaluating a {label}, including ownership records, approval status, access roads, and suitability for their intended use. Even when there is no official {label} listing published right now, our team can support your enquiry and share relevant options where available.</p>
        <p className="mt-3 text-body leading-relaxed text-muted">Before choosing a {label}, consider the local context, nearby infrastructure, water and road access, and the full cost of ownership. For plotted or built properties, verify DTCP or applicable approvals, parent documents, and boundaries on site. SMA REALESTATE AND BUILDERS follows a document-first process so you can compare options with confidence across Villupuram, Salem, and other Tamil Nadu locations we serve.</p>
        <p className="mt-3 text-body leading-relaxed text-muted">If you are planning to buy a {label}, send us your budget, preferred location, and timeline. We will guide you through available opportunities, site visits, and the paperwork required for a safe transaction. Contact SMA REALESTATE AND BUILDERS to discuss your {label} requirement and get clear, local advice.</p>
      </section>
      <section className="mt-12 max-w-3xl">
        <h2 className="font-display text-heading font-bold text-foreground">{type.label} FAQs</h2>
        <div className="mt-5">
          <Accordion items={[
            { q: `Does SMA REALESTATE AND BUILDERS currently list ${label} options?`, a: `Official listings may vary over time. If no ${label} is published on this page, you can still enquire and our team will share available options and guidance.` },
            { q: `What should I check before buying a ${label}?`, a: `Check ownership documents, approvals, site access, boundaries, and local suitability. SMA REALESTATE AND BUILDERS can help you review the key documents before you proceed.` },
            { q: `Can I enquire for ${label} options in a specific Tamil Nadu location?`, a: `Yes. Contact us with your preferred location, budget, and requirements. We serve Villupuram, Salem, Vandavasi, Kanchipuram, Madurantakam, Melmaruvathur, Acharapakam, Ulundurpet and Vikravandi.` },
            { q: `How do I start an enquiry with SMA REALESTATE AND BUILDERS?`, a: `Use the Contact Us page or WhatsApp button to share your requirement. Our team will respond with available options, next steps, and site visit support.` },
          ]} />
        </div>
      </section>
      <section className="mt-12 max-w-3xl">
        <h2 className="font-display text-heading font-bold text-foreground">Related links</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/buy" className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold">All Properties</Link>
          <Link href="/locations" className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold">Locations</Link>
          <Link href="/contact" className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold">Contact Us</Link>
        </div>
      </section>
    </>
  );
}
