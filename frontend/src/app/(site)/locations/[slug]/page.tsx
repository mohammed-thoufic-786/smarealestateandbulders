import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MapPin, MessageCircle } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { Accordion } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { PropertyCard } from "@/components/property/property-card";
import { getPropertiesByIds } from "@/lib/data/repository";
import { SERVICE_LOCATIONS, getServiceLocation } from "@/lib/data/locations";
import { faqJsonLd } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";
import { whatsappLink } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return SERVICE_LOCATIONS.map((location) => ({ slug: location.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const location = getServiceLocation(slug);
  if (!location) {
    return pageMetadata({
      title: "Location not found",
      description: "The requested service location is not available on SMA REALESTATE AND BUILDERS. Browse our active Tamil Nadu locations.",
      path: "/locations",
      canonical: null,
      robots: { index: false, follow: false },
    });
  }

      const titleMap: Record<string, string> = {
    salem: "Plots for Sale in Salem",
    villupuram: "Plots for Sale in Villupuram",
    vandavasi: "Property in Vandavasi",
    kanchipuram: "Property in Kanchipuram",
    madurantakam: "Property in Madurantakam",
    melmaruvathur: "Property in Melmaruvathur",
    acharapakam: "Property in Acharapakam",
    ulundurpet: "Property in Ulundurpet",
    vikravandi: "Property in Vikravandi",
  };
  const title = titleMap[location.slug] ?? `Property in ${location.name}`;
  return pageMetadata({
    title,
    description: location.metaDescription,
    path: `/locations/${location.slug}`,
    robots: { index: true, follow: true },
  });
}

export default async function LocationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const location = getServiceLocation(slug);
  if (!location) notFound();

  const properties = await getPropertiesByIds(location.propertySlugs);
  const hasListings = properties.length > 0;
  const nearby = location.nearbyAreas
    .map((areaSlug) => getServiceLocation(areaSlug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const otherLocations = SERVICE_LOCATIONS.filter((item) => item.slug !== location.slug).slice(0, 3);

  const faqs = [
    {
      q: `Are there SMA properties in ${location.name}?`,
      a: properties.length
        ? `Yes. SMA currently publishes ${properties.length} official ${properties.length === 1 ? "property" : "properties"} connected with ${location.name}. Each page includes the original layout drawing where available.`
        : `SMA does not currently publish an official property in ${location.name}. Use the enquiry button on this page and our team will share what is available.`,
    },
    {
      q: `What should I check before buying in ${location.name}?`,
      a: `${location.localContext} ${location.buyingNotes.join(" ")}`,
    },
    {
      q: `Can I ask about a site visit in ${location.name}?`,
      a: `Yes. Send a WhatsApp message or use the contact form and tell us which type of property you are looking for in ${location.name}. Our team will reply with the next steps.`,
    },
  ];

  return (
    <div className="bg-cream">
      <PageHeader
        eyebrow="Location"
        title={
          hasListings
            ? `Plots for Sale in ${location.name}, Tamil Nadu`
            : `Property enquiries in ${location.name}, Tamil Nadu`
        }
        description={location.intro}
      />

      <div className="container-x py-8 sm:py-14">
        <Breadcrumbs
          items={[
            { label: "Locations", href: "/locations" },
            { label: location.name },
          ]}
          path={`/locations/${location.slug}`}
        />

        <section className="mt-8 max-w-3xl">
          <h2 className="font-display text-heading font-bold text-foreground">
            About {location.name}
          </h2>
          <p className="mt-3 text-pretty text-body leading-relaxed text-muted">
            {location.localContext}
          </p>
          <p className="mt-2 flex items-center gap-2 text-body text-muted">
            <MapPin className="h-4 w-4 shrink-0 text-gold" /> {location.district}, Tamil Nadu
          </p>
        </section>

        <section className="mt-12 max-w-3xl">
          <h2 className="font-display text-heading font-bold text-foreground">
            What to check in {location.name}
          </h2>
          <ul className="mt-5 space-y-3">
            {location.buyingNotes.map((note) => (
              <li
                key={note}
                className="flex gap-3 rounded-xl border border-gold/20 bg-surface p-4 text-body leading-relaxed text-muted"
              >
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </section>

                <section className="mt-12" aria-labelledby="location-properties">
          <h2 id="location-properties" className="font-display text-heading font-bold text-foreground">
            {hasListings ? `SMA properties in ${location.name}` : `Property enquiries in ${location.name}`}
          </h2>
          {properties.length > 0 ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {properties.map((property) => (
                <PropertyCard key={property._id} property={property} />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-gold/25 bg-surface p-6 text-body leading-relaxed text-muted">
              <p className="font-semibold text-foreground">Coming soon in {location.name}</p>
              <p className="mt-2">
                We do not currently publish an official SMA property listing in {location.name}. Our team can still help you enquire about suitable plot and property options, document checks, and site visit planning in and around {location.district} district.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/contact" className={buttonVariants({ size: "lg" })}>
                  Enquire now <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={whatsappLink(`Hello SMA REALESTATE AND BUILDERS, I would like to enquire about property options in ${location.name}. Please share the details.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-analytics-location="location_empty_state"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp us
                </a>
              </div>
            </div>
          )}
        </section>

        {!hasListings && <LocationComingSoonContent location={location} nearby={nearby.length > 0 ? nearby : otherLocations} />}

        {hasListings && (
          <section className="mt-12 max-w-3xl">
          <h2 className="font-display text-heading font-bold text-foreground">
            Ask about availability and documents
          </h2>
          <p className="mt-3 text-body leading-relaxed text-muted">
            Ask about current availability, documents and site visits. Prices are shared on request.
          </p>
          <a
            href={whatsappLink(
              `Hello SMA REALESTATE AND BUILDERS, I am interested in plots and property options in ${location.name}. Please share more details.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            data-analytics-location="location_page"
            className={buttonVariants({ size: "lg", className: "mt-5" })}
          >
            <MessageCircle className="h-4 w-4" /> Chat about {location.name}
          </a>
        </section>
        )}

        {hasListings && (
        <section className="mt-12 max-w-3xl">
          <h2 className="font-display text-heading font-bold text-foreground">
            Frequently asked questions
          </h2>
          <div className="mt-5">
            <Accordion items={faqs} />
          </div>
          <JsonLd data={faqJsonLd(faqs, `/locations/${location.slug}`)} />
        </section>
        )}

        <section className="mt-12">
          <h2 className="font-display text-heading font-bold text-foreground">Continue exploring</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/buy"
              data-analytics-event="select_content"
              data-analytics-content-id="view_properties"
              data-analytics-location="location_page"
              className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold"
            >
              All properties <ArrowRight className="ml-1 inline h-4 w-4" />
            </Link>
            <Link
              href="/locations"
              data-analytics-event="select_content"
              data-analytics-content-id="explore_locations"
              data-analytics-location="location_page"
              className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold"
            >
              All locations
            </Link>
          </div>
          {(nearby.length > 0 || otherLocations.length > 0) && (
            <div className="mt-6">
              <h3 className="font-display text-subheading font-semibold text-foreground">
                {nearby.length > 0 ? "Nearby areas we serve" : "Other locations we serve"}
              </h3>
              <div className="mt-3 flex flex-wrap gap-3">
                {(nearby.length > 0 ? nearby : otherLocations).map((item) => (
                  <Link
                    key={item.slug}
                    href={`/locations/${item.slug}`}
                    className="text-nav font-semibold text-gold-600 underline-offset-4 hover:underline"
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

type LocationWithContent = (typeof SERVICE_LOCATIONS)[number];

function LocationComingSoonContent({
  location,
  nearby,
}: {
  location: LocationWithContent;
  nearby: LocationWithContent[];
}) {
  const name = location.name;
  const district = location.district;
  const nearbyNames = nearby.map((n) => n.name).slice(0, 3).join(", ");
  return (
    <>
      <section className="mt-12 max-w-3xl">
        <h2 className="font-display text-heading font-bold text-foreground">Buying property in {name}</h2>
        <p className="mt-4 text-body leading-relaxed text-muted">
          {name} in {district} district is an area where buyers often look for residential plots, future home sites, and long-term land investments. At SMA REALESTATE AND BUILDERS, we help customers evaluate opportunities around {name} with a document-first approach. Even when an official listing is not currently published on this page, our team can guide you on available options, local pricing expectations, and the practical checks that matter before you commit to a property.
        </p>
        <p className="mt-3 text-body leading-relaxed text-muted">
          When considering DTCP approved layouts and plotted developments near {name}, it is important to verify the approval number, layout plan, parent documents, and access roads. We encourage buyers to inspect the original layout drawing, confirm plot boundaries on site, and understand connectivity to nearby landmarks, schools, markets, and transport routes. Our local knowledge across Tamil Nadu helps you compare {name} with nearby areas{nearbyNames ? ` such as ${nearbyNames}` : ""} so you can make a confident decision.
        </p>
        <p className="mt-3 text-body leading-relaxed text-muted">
          SMA REALESTATE AND BUILDERS supports you from first enquiry to site visit and documentation review. If you are looking for a plot in {name}, share your budget, preferred size, and timeline. We will respond with suitable options, explain the paperwork clearly, and arrange the next steps. For genuine guidance and transparent property support in {district} district, contact our team today.
        </p>
      </section>

      <section className="mt-12 max-w-3xl">
        <h2 className="font-display text-heading font-bold text-foreground">Frequently asked questions about {name}</h2>
        <div className="mt-5">
          <Accordion
            items={[
              { q: `Is SMA REALESTATE AND BUILDERS active in ${name}?`, a: `Yes. SMA REALESTATE AND BUILDERS assists buyers with property enquiries in ${name} and across ${district} district. Contact us to check current availability.` },
              { q: `Can I find DTCP approved layouts near ${name}?`, a: `DTCP approval depends on the specific layout. We help you verify approval details, layout drawings, and related documents before you proceed.` },
              { q: `How do I enquire about plots in ${name}?`, a: `Use the Contact Us page or WhatsApp button on this page. Share your requirement and our team will respond with suitable options and next steps.` },
              { q: `Do you arrange site visits in ${name}?`, a: `Yes. Once we understand your requirement, SMA REALESTATE AND BUILDERS can help arrange a site visit and guide you through the document verification process.` },
            ]}
          />
        </div>
      </section>

      <section className="mt-12 max-w-3xl">
        <h2 className="font-display text-heading font-bold text-foreground">Explore nearby options</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/buy/type/residential-plot" className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold">Residential Plots</Link>
          <Link href="/buy" className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold">All Properties</Link>
          <Link href="/contact" className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold">Contact Us</Link>
          {nearby.map((item) => (
            <Link key={item.slug} href={`/locations/${item.slug}`} className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold">{item.name}</Link>
          ))}
        </div>
      </section>
    </>
  );
}