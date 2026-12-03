import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import { Suspense } from "react";
import { JsonLd } from "@/components/JsonLd";
import { AnalyticsProvider } from "@/components/analytics/analytics";
import { AnalyticsClickTracker } from "@/components/analytics/analytics-click-tracker";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { AppProviders } from "@/components/providers/app-providers";
import { siteJsonLd } from "@/lib/schema";
import { SITE } from "@/lib/site";
import { BRAND_SUFFIX, HOME_DESCRIPTION, HOME_TITLE } from "@/lib/seo";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
  weight: ["400", "600", "700"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: HOME_TITLE,
    template: `%s | ${BRAND_SUFFIX}`,
  },
  description: HOME_DESCRIPTION,
  authors: [{ name: SITE.legalName }],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0B2D20",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`overflow-x-clip ${playfair.variable} ${inter.variable}`}>
      <body className="min-h-0 overflow-x-clip bg-background text-foreground antialiased sm:min-h-screen">
        <Suspense fallback={null}>
          <GoogleAnalytics />
        </Suspense>
        <AnalyticsClickTracker />
        <JsonLd data={siteJsonLd()} />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-primary-deep focus:px-4 focus:py-2 focus:text-gold"
        >
          Skip to content
        </a>
        <AppProviders>
          <AnalyticsProvider>{children}</AnalyticsProvider>
        </AppProviders>
      </body>
    </html>
  );
}
