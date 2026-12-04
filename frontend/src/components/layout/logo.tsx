import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { BRAND_NAME } from "@/lib/site";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-8 w-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#123F2B" />
      <path
        d="M8 17.2 16 10l8 7.2"
        stroke="#C6A052"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 16.4V23h11v-6.6"
        stroke="#C6A052"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  className,
  light = false,
  priority = false,
}: {
  className?: string;
  light?: boolean;
  priority?: boolean;
}) {
  const brandWords = BRAND_NAME.split(/\s+/).filter(Boolean);
  const brandLine1 = brandWords.slice(0, 2).join(" ");
  const brandLine2 = brandWords.slice(2).join(" ");

  // Nav/menu: transparent trimmed logo (no white box on cream). Footer: original logo in light chip on dark bg.
  const navLogo = "/brand/sma-logo-nav.webp";
  const footerLogo = "/brand/sma-logo.webp";

  return (
    <Link
      href="/"
      className={cn("group inline-flex min-w-0 items-center gap-2.5", className)}
      aria-label={BRAND_NAME.replace(/\bREALESTATE\b/, "Real Estate")}
    >
      {light ? (
        <span className="inline-flex shrink-0 items-center justify-center rounded-xl bg-cream/95 p-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
          <Image
            src={footerLogo}
            alt={BRAND_NAME}
            width={1024}
            height={1024}
            priority={priority}
            unoptimized
            sizes="(min-width: 640px) 46px, 42px"
            className="h-9 w-[42px] shrink-0 object-contain sm:h-10 sm:w-[46px]"
          />
        </span>
      ) : (
        <Image
          src={navLogo}
          alt={BRAND_NAME}
          width={1024}
          height={881}
          priority={priority}
          unoptimized
          sizes="(min-width: 1280px) 60px, (min-width: 1024px) 46px, (min-width: 768px) 42px, 46px"
          className="h-10 w-[46px] shrink-0 object-contain mix-blend-darken md:h-9 md:w-[42px] lg:h-10 lg:w-[46px] xl:h-[52px] xl:w-[60px]"
        />
      )}
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            "whitespace-nowrap font-display font-extrabold tracking-tight",
            light
              ? "text-nav text-white"
              : "text-[17px]/[1.4] text-foreground sm:text-[20px]/[1.4] md:text-nav xl:text-[22px]/[1.4]",
          )}
        >
          {brandLine1}
        </span>
        <span
          className={cn(
            "mt-1 whitespace-nowrap font-semibold uppercase",
            light
              ? "text-eyebrow tracking-[0.24em] text-line"
              : "text-[11px]/[1.5] tracking-[0.16em] text-muted sm:text-[13px]/[1.5] sm:tracking-[0.24em] md:text-eyebrow md:tracking-[0.24em] xl:text-[18.5px]/[1.5]",
          )}
        >
          {brandLine2}
        </span>
      </span>
    </Link>
  );
}
