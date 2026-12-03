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

  return (
    <Link
      href="/"
      className={cn("group inline-flex min-w-0 items-center gap-2.5", className)}
      aria-label={BRAND_NAME}
    >
      <Image
        src="/brand/sma-logo.png"
        alt={BRAND_NAME}
        width={1024}
        height={1024}
        priority={priority}
        sizes="48px"
        className="h-9 w-auto shrink-0 object-contain transition-transform duration-300 group-hover:scale-105"
      />
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            "whitespace-nowrap font-display text-[15px] font-extrabold tracking-tight sm:text-base",
            light ? "text-white" : "text-foreground",
          )}
        >
          {brandLead}
        </span>
        <span
          className={cn(
            "mt-0.5 whitespace-nowrap text-[8px] font-semibold uppercase tracking-[0.12em] sm:text-[9.5px] sm:tracking-[0.16em]",
            light ? "text-line" : "text-muted",
          )}
        >
          {brandRest}
        </span>
      </span>
    </Link>
  );
}
