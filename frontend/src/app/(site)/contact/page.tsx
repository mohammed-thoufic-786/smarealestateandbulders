import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { LazyContactMap } from "@/components/contact/lazy-contact-map";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/layout/page-header";
import { Accordion } from "@/components/ui/accordion";
import { formatAddress, SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import { ContactForm } from "./contact-form";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Contact Us | Villupuram",
    description: `Contact SMA REALESTATE AND BUILDERS in Villupuram, Tamil Nadu. Call ${SITE.displayPhone}, WhatsApp us, or email ${SITE.email} for property guidance.`,
    path: "/contact",
    robots: { index: true, follow: true },
  });
}

const SERVICE_AREAS = [
  { name: "Villupuram", note: "Our home base for plotted developments, site visits, and document support." },
  { name: "Salem", note: "Official plot enquiries and guidance for buyers exploring Salem district opportunities." },
  { name: "Vandavasi", note: "Property enquiries with local guidance for Tiruvannamalai district buyers." },
  { name: "Kanchipuram", note: "Support for buyers looking at plots and long-term property options near Kanchipuram." },
  { name: "Madurantakam", note: "Enquiry assistance for plotted developments and nearby Chengalpattu district locations." },
  { name: "Melmaruvathur", note: "Help with property enquiries, approvals, and site visit planning around Melmaruvathur." },
  { name: "Acharapakam", note: "Guidance for buyers comparing plot options and connectivity in Chengalpattu district." },
  { name: "Ulundurpet", note: "Property enquiry support for Kallakurichi district and nearby Villupuram areas." },
  { name: "Vikravandi", note: "Local assistance for buyers exploring plots and land opportunities near Villupuram." },
];

const FAQS = [
  { q: "How can I contact SMA REALESTATE AND BUILDERS?", a: `You can call ${SITE.displayPhone}, send a WhatsApp message, email ${SITE.email}, or visit our Villupuram office. Our team will respond with clear next steps based on your property requirement.` },
  { q: "Which areas do you serve in Tamil Nadu?", a: "We assist property buyers in Villupuram, Salem, Vandavasi, Kanchipuram, Madurantakam, Melmaruvathur, Acharapakam, Ulundurpet and Vikravandi. If your preferred area is nearby, contact us and we will guide you." },
  { q: "Can I schedule a site visit?", a: "Yes. Contact us with the property or location you are interested in, and SMA REALESTATE AND BUILDERS will help arrange a site visit at a convenient time. We can also explain what documents to review during the visit." },
  { q: "Do you help with property documents and approvals?", a: "Yes. We follow a document-first approach and help buyers understand layout drawings, approvals, ownership documents, and key checks before proceeding with any property decision." },
  { q: "What should I keep ready before calling?", a: "Keep your preferred location, budget range, plot or property size, intended use, and timeline ready. If you have already seen a listing, note the property name or link so our team can assist you faster." },
  { q: "How does the enquiry process work?", a: "After you contact us, we understand your requirement, share suitable options, explain available documents, and arrange a site visit if needed. We then guide you through the next steps so you can make an informed decision." },
];

export default function ContactPage() {
  const address = formatAddress();
  const mapQuery = encodeURIComponent(address);
  const items = [
    { icon: Phone, label: "Phone", value: SITE.displayPhone, href: `tel:${SITE.phone}` },
    { icon: MessageCircle, label: "WhatsApp", value: "Chat on WhatsApp", href: SITE.whatsapp },
    { icon: Mail, label: "Email", value: SITE.email, href: `mailto:${SITE.email}` },
    { icon: MapPin, label: "Office", value: address, href: `https://maps.google.com/?q=${mapQuery}` },
  ];

  const localBusinessLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: SITE.name,
    url: `${SITE.url}/contact`,
    telephone: SITE.phone,
    email: SITE.email,
    logo: `${SITE.url}/brand/sma-logo.webp`,
    image: `${SITE.url}/og-home.png`,
    address: { "@type": "PostalAddress", streetAddress: SITE.address.street, addressLocality: SITE.address.city, addressRegion: SITE.address.region, postalCode: SITE.address.postal, addressCountry: SITE.address.country },
    areaServed: SERVICE_AREAS.map((area) => ({ "@type": "City", name: area.name })),
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "20:00" }],
  };

  return (
    <div className="bg-cream">
      <PageHeader eyebrow="Contact" title="Let's talk property" description="Whether you're buying, selling or just exploring, SMA REALESTATE AND BUILDERS is here to help with clear guidance and document-first support." breadcrumb={[{ href: "/contact", label: "Contact" }]} />
      <div className="container-x py-8 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-heading font-bold text-foreground">Contact SMA REALESTATE AND BUILDERS</h2>
          <p className="mt-4 text-body leading-relaxed text-muted">SMA REALESTATE AND BUILDERS is a Tamil Nadu real-estate company helping families and investors buy plots, villas, agricultural land, apartments, independent houses, and commercial properties with clear paperwork and fair pricing. If you are looking for property in Villupuram, Salem, or nearby districts, our team can guide you from the first enquiry to site visit and document review. We focus on practical advice, local market understanding, and transparent communication so you can make a confident property decision.</p>
          <p className="mt-3 text-body leading-relaxed text-muted">Every buyer has different needs, whether it is a first plot purchase, a home for the family, or a long-term land investment. Share your requirements, preferred location, budget, and timeline, and we will respond with suitable options and practical next steps. You can reach us by phone, WhatsApp, email, or by visiting our office in Villupuram during working hours.</p>
        </div>
        <div data-testid="contact-grid" className="mt-10 grid items-start gap-6 sm:gap-9 lg:grid-cols-[45fr_55fr] lg:gap-10">
          <div data-testid="contact-details" className="min-w-0 space-y-6">
            <h2 className="font-display text-subheading font-semibold text-foreground">{SITE.name}</h2>
            <div className="space-y-3">
              {items.map((item) => (
                <a key={item.label} href={item.href} target={item.href.startsWith("http") ? "_blank" : undefined} rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined} data-analytics-location="contact_page" className="flex items-start gap-4 rounded-2xl border border-gold/25 bg-espresso p-5 transition-colors hover:border-gold/60">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold"><item.icon className="h-5 w-5" /></span>
                  <span className="min-w-0">
                    <span className="block text-eyebrow font-semibold uppercase tracking-wide text-white/60">{item.label}</span>
                    <span className="mt-1 block break-words text-body font-semibold text-white">{item.value}</span>
                  </span>
                </a>
              ))}
            </div>
            <div className="rounded-2xl border border-gold/25 bg-espresso p-5">
              <p className="flex items-center gap-2 text-body font-semibold text-white"><Clock className="h-4 w-4 text-gold" /> Office hours</p>
              <p className="mt-2 text-body text-white/60">Monday – Saturday · 9:00 am – 8:00 pm IST</p>
              <p className="text-body text-white/60">Sunday · By appointment</p>
            </div>
            <LazyContactMap src={`https://www.google.com/maps?q=${mapQuery}&z=14&output=embed`} title={`${SITE.name} office location`} />
          </div>
          <div className="min-w-0">
            <ContactForm />
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" data-analytics-location="contact_page" className="inline-flex items-center gap-2 rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground transition-colors hover:border-gold hover:text-gold"><MessageCircle className="h-4 w-4" /> WhatsApp us</a>
              <a href={`tel:${SITE.phone}`} data-analytics-location="contact_page" className="inline-flex items-center gap-2 rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground transition-colors hover:border-gold hover:text-gold"><Phone className="h-4 w-4" /> Call now</a>
            </div>
          </div>
        </div>

        <section className="mt-12 sm:mt-16">
          <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
            <div className="rounded-2xl border border-gold/25 bg-surface p-6">
              <h2 className="font-display text-subheading font-semibold text-foreground">How the enquiry process works</h2>
              <p className="mt-4 max-w-[70ch] text-body leading-relaxed text-muted">When you contact SMA REALESTATE AND BUILDERS, we start by understanding your requirement, including location, budget, property type, and timeline. Our team then shares suitable options, explains the available documents, and answers your questions clearly. If the property matches your needs, we help arrange a site visit and guide you through the important checks before you make a decision.</p>
            </div>
            <div className="rounded-2xl border border-gold/25 bg-surface p-6">
              <h2 className="font-display text-subheading font-semibold text-foreground">What to keep ready when calling</h2>
              <p className="mt-4 max-w-[70ch] text-body leading-relaxed text-muted">To help us assist you quickly, keep your preferred location, budget range, expected plot or property size, and intended use ready. If you are calling about a specific listing, note the property name or page link. It also helps to have your timeline and any questions about approvals, documents, or site visits prepared in advance.</p>
            </div>
            <div className="rounded-2xl border border-gold/25 bg-surface p-6">
              <h2 className="font-display text-subheading font-semibold text-foreground">How we help</h2>
              <p className="mt-4 max-w-[70ch] text-body leading-relaxed text-muted">Our team helps you shortlist properties, understand location advantages, review layout drawings and approvals, and plan site visits. We focus on transparent communication so you know what documents are available, what checks are needed, and what the next step should be. Whether you are buying your first plot or evaluating land for investment, SMA REALESTATE AND BUILDERS provides practical, local guidance across Tamil Nadu.</p>
            </div>
          </div>
        </section>
        <section className="mt-12 sm:mt-16">
          <h2 className="font-display text-heading font-bold text-foreground">Service areas</h2>
          <p className="mt-3 max-w-[75ch] text-body text-muted">We assist buyers across these Tamil Nadu locations:</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {SERVICE_AREAS.map((area) => (
              <div key={area.name} className="rounded-2xl border border-gold/25 bg-surface p-5">
                <p className="font-semibold text-foreground">{area.name}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{area.note}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="mt-12 sm:mt-16">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:items-start lg:gap-12">
            <div>
              <h2 className="font-display text-heading font-bold text-foreground">Frequently asked questions</h2>
              <p className="mt-4 max-w-[60ch] text-body leading-relaxed text-muted">Answers to common questions about contacting our team, site visits, property documents, and the enquiry process.</p>
            </div>
            <div className="min-w-0"><Accordion items={FAQS} /></div>
          </div>
        </section>
        <section className="mt-12 sm:mt-16">
          <h2 className="font-display text-heading font-bold text-foreground">Continue exploring</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/buy" className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold">Browse Properties</Link>
            <Link href="/locations" className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold">Locations</Link>
            <Link href="/about" className="rounded-full border border-gold/40 px-5 py-2.5 text-nav font-semibold text-foreground hover:border-gold hover:text-gold">About Us</Link>
          </div>
        </section>
      </div>
      <JsonLd data={localBusinessLd} />
    </div>
  );
}
