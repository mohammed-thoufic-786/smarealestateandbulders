"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { useToast } from "@/components/providers/app-providers";

export function ShareLinks({ title, url }: { title: string; url: string }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Article link copied to clipboard.", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Could not share. Copy the URL from your browser.", "info");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Article link copied to clipboard.", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Could not copy the link. Copy the URL from your browser.", "info");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={share}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 text-nav font-semibold text-gold transition-colors hover:border-gold hover:bg-gold/20"
        aria-label="Share this article"
      >
        <Share2 className="h-4 w-4" aria-hidden="true" />
        Share
      </button>
      <button
        type="button"
        onClick={copy}
        className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-nav font-semibold text-foreground transition-colors hover:border-gold hover:text-gold-600"
        aria-label="Copy article link"
      >
        {copied ? (
          <Check className="h-4 w-4 text-success" aria-hidden="true" />
        ) : (
          <Link2 className="h-4 w-4" aria-hidden="true" />
        )}
        {copied ? "Copied" : "Copy link"}
      </button>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-nav font-semibold text-foreground transition-colors hover:border-gold hover:text-gold-600"
        aria-label="Share this article on WhatsApp"
      >
        WhatsApp
      </a>
    </div>
  );
}
