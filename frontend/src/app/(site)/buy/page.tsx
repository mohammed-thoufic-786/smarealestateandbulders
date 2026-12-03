import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ListingView } from "@/components/property/listing-view";
import { pageMetadata } from "@/lib/seo";
import type { RawSearchParams } from "@/lib/search-params";
import styles from "./buy.module.css";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Plots & Villas for Sale in TN",
    description:
      "Browse official plots and enquire about villas, land and homes across Villupuram, Salem and Tamil Nadu with SMA REALESTATE AND BUILDERS. Call for details.",
    path: "/buy",
  });
}

export default async function BuyPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  return (
    <div className="bg-cream">
      <PageHeader
        eyebrow="For sale"
        title="Properties for sale"
        description="Explore homes, plots and commercial spaces listed for sale across Tamil Nadu. Filter by location, budget and type to find your fit."
        breadcrumb={[{ href: "/buy", label: "Buy" }]}
      />
      <div className={styles.buyPage}>
        <ListingView
          basePath="/buy"
          searchParams={sp}
          preset={{ listingType: "buy" }}
          mobileEqualActions
        />
      </div>
    </div>
  );
}
