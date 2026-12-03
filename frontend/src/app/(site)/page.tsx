import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Hero } from "@/components/home/hero";
import { Founder } from "@/components/home/founder";
import { SuccessInNumbers } from "@/components/home/success-in-numbers";
import { FeaturedProperties } from "@/components/home/featured-properties";
import { ExploreByType } from "@/components/home/explore-by-type";
import { ExploreByLocation } from "@/components/home/explore-by-location";
import { WhyChooseUs } from "@/components/home/why-choose-us";
import { AvailabilityOfLoans } from "@/components/home/learn";
import { Testimonials } from "@/components/home/testimonials";
import { FinalCta } from "@/components/home/final-cta";
import { AboutUs } from "@/components/home/about-us";
import { StoryCommitment } from "@/components/home/story-commitment";
import styles from "./home.module.css";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Plots in Villupuram & Salem",
    description:
      "Explore official plots and property enquiries in Villupuram, Salem and Tamil Nadu with SMA REALESTATE AND BUILDERS. Call our team for clear guidance.",
    path: "/",
  });
}

export default function HomePage() {
  return (
    <div className={styles.home}>
      {/* 01 */} <Hero />
      {/* 02 */} <Founder />
      {/* 03 */} <SuccessInNumbers />
      {/* 04 */} <FeaturedProperties />
      {/* 05 */} <ExploreByType />
      {/* 06 */} <ExploreByLocation />
      {/* 07 */} <WhyChooseUs />
      {/* 08 */} <AvailabilityOfLoans />
      {/* 09 */} <Testimonials />
      {/* 10 */} <FinalCta />
      {/* 11 */} <AboutUs />
      {/* 12 */} <StoryCommitment />
    </div>
  );
}
