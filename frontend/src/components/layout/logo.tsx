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
  const [brandLead, ...brandRestWords] = BRAND_NAME.split(" ");
  const brandRest = brandRestWords.join(" ");
  // Nav/menu (cream bg): transparent trimmed logo. Footer (dark bg): original logo in light chip.
  const navLogo = "/brand/sma-logo-nav.png";
  const footerLogo = "/brand/sma-logo.png";

  return (
    <Link
      href="/"
      className={cn("group inline-flex min-w-0 items-center gap-3", className)}
      aria-label={BRAND_NAME}
    >
      {light ? (
        <span className="inline-flex shrink-0 items-center justify-center rounded-xl bg-cream/95 p-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
          <Image
            src={footerLogo}
            alt={BRAND_NAME}
            width={1024}
            height={1024}
            priority={priority}
            sizes="48px"
            className="h-9 w-auto shrink-0 object-contain transition-transform duration-300 group-hover:scale-105 sm:h-10"
          />
        </span>
      ) : (
        <Image
          src={navLogo}
          alt={BRAND_NAME}
          width={1024}
          height={881}
          priority={priority}
          sizes="(min-width: 1024px) 70px, (min-width: 640px) 65px, 56px"
          className="h-12 w-auto shrink-0 object-contain transition-transform duration-300 group-hover:scale-105 sm:h-14 lg:h-[60px]"
        />
      )}
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            "whitespace-nowrap font-display text-[20px] font-extrabold tracking-tight sm:text-[22px] lg:text-[24px]",
            light ? "text-white" : "text-foreground",
          )}
        >
          {brandLead}
        </span>
        <span
          className={cn(
            "mt-1 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.14em] sm:text-[11px] sm:tracking-[0.16em] lg:text-[13px] lg:tracking-[0.18em]",
            light ? "text-line" : "text-muted",
          )}
        >
          {brandRest}
        </span>
      </span>
    </Link>
  );
}
