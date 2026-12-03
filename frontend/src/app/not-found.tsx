import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { pageMetadata } from "@/lib/seo";
import { BRAND_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Page not found",
  absoluteTitle: `Page not found | ${BRAND_NAME}`,
  description: "The page you are looking for does not exist or may have moved. Explore properties, locations and contact SMA REALESTATE AND BUILDERS.",
  path: "/404",
  canonical: null,
  robots: { index: false, follow: true },
});

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <Logo />
      <p className="mt-16 font-display text-8xl font-bold text-gold">404</p>
      <h1 className="mt-4 font-display text-display-3 font-bold text-primary">
        This page took a wrong turn
      </h1>
      <p className="mt-3 max-w-md text-body leading-relaxed text-muted">
        The page you&apos;re looking for doesn&apos;t exist or may have moved. Let&apos;s get you back on track.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-full bg-primary px-6 text-nav font-semibold text-white hover:bg-primary-deep"
        >
          Go home
        </Link>
        <Link
          href="/buy"
          className="inline-flex h-11 items-center rounded-full border border-gold px-6 text-nav font-semibold text-primary hover:bg-gold/10"
        >
          Browse properties
        </Link>
      </div>
    </div>
  );
}