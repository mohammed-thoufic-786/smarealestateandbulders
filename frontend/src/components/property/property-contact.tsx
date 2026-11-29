"use client";

import { Phone, MessageCircle, CalendarCheck, FileDown } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { EnquiryModal } from "./enquiry-modal";
import { SiteVisitModal } from "./site-visit-modal";
import { ShareButton } from "./share-button";
import { site } from "@/lib/site";

interface Summary {
  id: string;
  title: string;
  location: string;
  slug: string;
  category: string;
  price: number;
  listingType: string;
  verified: boolean;
}

export function EnquiryPanel({ property }: { property: Summary }) {
  const priceText = property.price > 0 ? formatINR(property.price, { compact: true }) : "Price on request";

  return (
    <div
      data-analytics-location="property_detail"
      data-analytics-property-id={property.id}
      data-analytics-property-name={property.title}
      data-analytics-property-location={property.location}
      data-analytics-property-category={property.category}
      className="space-y-4 sm:sticky sm:top-24"
    >
      <div className="rounded-2xl border border-gold/30 bg-espresso p-6">
        <p className="text-eyebrow font-semibold uppercase tracking-wide text-white/60">Price</p>
        <p className="mt-1 font-display text-price font-bold text-white">{priceText}</p>

        <div className="mt-5 space-y-2.5">
          <EnquiryModal
            propertyId={property.id}
            propertyTitle={property.title}
            propertySlug={property.slug}
            analyticsLocation="property_detail"
            triggerVariant="primary"
            triggerSize="lg"
            triggerClassName="w-full"
            triggerLabel={
              <>
                <MessageCircle className="h-4 w-4" /> Enquire now
              </>
            }
          />
          <SiteVisitModal
            propertyTitle={property.title}
            propertyId={property.id}
            propertySlug={property.slug}
            analyticsLocation="property_detail"
            triggerLabel={
              <>
                <CalendarCheck className="h-4 w-4" /> Schedule Site Visit
              </>
            }
            triggerSize="lg"
            triggerClassName="w-full border-gold/45 bg-white/5 text-white hover:border-gold hover:bg-white/10 hover:text-white focus-visible:outline-gold active:bg-white/15"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={`tel:${site.phone.replace(/\s/g, "")}`}
              className="flex items-center justify-center gap-2 rounded-full border border-gold/30 py-2.5 text-nav font-semibold text-white transition-colors hover:border-gold hover:text-gold"
            >
              <Phone className="h-4 w-4" /> Call
            </a>
          <EnquiryModal
            propertyId={property.id}
            propertyTitle={property.title}
            propertySlug={property.slug}
            analyticsLocation="property_detail_secondary"
            triggerVariant="outline"
            triggerSize="md"
            triggerClassName="w-full border-gold/30 bg-transparent text-white hover:border-gold hover:text-gold"
            triggerLabel={
              <>
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </>
            }
          />
          </div>
          <a
            href="#brochure"
            data-analytics-event="select_content"
            data-analytics-content-id="brochure"
            data-analytics-content-name="Property brochure"
            className="flex items-center justify-center gap-2 rounded-full border border-gold/30 py-2.5 text-nav font-semibold text-white transition-colors hover:border-gold hover:text-gold"
          >
            <FileDown className="h-4 w-4" /> Download brochure
          </a>
        </div>

        <div className="mt-5 flex items-center gap-2 border-t border-gold/30 pt-5">
          <ShareButton title={property.title} label />
        </div>
      </div>

      <p className="px-1 text-sm leading-relaxed text-white/60">
        Prices are available on request. Confirm current pricing and documents with our team before committing.
      </p>
    </div>
  );
}

export function MobileActionBar({ property }: { property: Summary }) {
  return (
    <div
      data-analytics-location="property_mobile_bar"
      data-analytics-property-id={property.id}
      data-analytics-property-name={property.title}
      data-analytics-property-location={property.location}
      data-analytics-property-category={property.category}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/30 bg-espresso/95 px-3 py-2.5 backdrop-blur-lg lg:hidden"
    >
      <div className="flex items-center gap-2">
        <a
          href={`tel:${site.phone.replace(/\s/g, "")}`}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/30 text-white transition-colors hover:border-gold hover:text-gold"
          aria-label={`Call ${site.displayPhone}`}
        >
          <Phone className="h-4 w-4" />
        </a>
        <EnquiryModal
          propertyId={property.id}
          propertyTitle={property.title}
          propertySlug={property.slug}
          analyticsLocation="property_mobile_bar_icon"
          triggerVariant="outline"
          triggerSize="icon"
          triggerClassName="h-11 w-11 shrink-0 border-gold/30 bg-transparent text-white hover:border-gold hover:text-gold"
          triggerAriaLabel={`Enquire about ${property.title} on WhatsApp`}
          triggerLabel={<MessageCircle className="h-4 w-4" />}
        />
        <EnquiryModal
          propertyId={property.id}
          propertyTitle={property.title}
          propertySlug={property.slug}
          analyticsLocation="property_mobile_bar"
          triggerVariant="primary"
          triggerSize="lg"
          triggerClassName="flex-1"
          triggerLabel={
            <>
              <MessageCircle className="h-4 w-4" /> Enquire
            </>
          }
        />
      </div>
    </div>
  );
}
