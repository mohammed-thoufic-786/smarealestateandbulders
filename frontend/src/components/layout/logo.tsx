import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { site } from "@/lib/site";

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

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={cn("group inline-flex min-w-0 items-center", className)} aria-label={site.name}>
      <Image
        src="/logo.png"
        alt={site.name}
        width={1024}
        height={1024}
        priority
        className={cn(
          "h-10 w-auto shrink-0 object-contain transition-transform duration-300 group-hover:scale-[1.02] sm:h-11 lg:h-10",
          
        )}
      />
    </Link>
  );
}
