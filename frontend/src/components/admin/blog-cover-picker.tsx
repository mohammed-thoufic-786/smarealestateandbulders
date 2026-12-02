"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Check, ImagePlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { adminApi, type AdminRecord } from "@/lib/admin-api";
import { adminText } from "@/lib/admin-format";
import { isAllowedBlogImageUrl } from "@/lib/blog";

export interface BlogCoverValue {
  url: string;
  alt: string;
  publicId?: string;
}

export function BlogCoverPicker({
  value,
  onChange,
  titleFallback,
}: {
  value: BlogCoverValue;
  onChange: (value: BlogCoverValue) => void;
  titleFallback: string;
}) {
  const [assets, setAssets] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const coverUrlError =
    value.url.trim() && !isAllowedBlogImageUrl(value.url)
      ? "Use a site-relative path or an HTTPS image hosted on res.cloudinary.com."
      : "";

  useEffect(() => {
    let active = true;
    adminApi
      .listUploads()
      .then((result) => {
        if (active) setAssets(result.items);
      })
      .catch(() => {
        if (active) setAssets([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function select(asset: AdminRecord) {
    const url = adminText(asset.secure_url ?? asset.url, "");
    if (!url) return;
    onChange({
      url,
      alt: value.alt || adminText(asset.alt, "") || titleFallback,
      publicId: adminText(asset.public_id, "") || undefined,
    });
  }

  return (
    <section className="min-w-0 rounded-2xl border border-line bg-cream/30 p-5">
      <div className="flex items-center gap-2">
        <ImagePlus className="h-5 w-5 text-gold" aria-hidden="true" />
        <h2 className="font-semibold text-primary">Cover image</h2>
      </div>
      <p className="mt-1 text-sm text-muted">
        Choose an uploaded image or paste a Cloudinary image URL. The alt text should describe the
        image for search engines and screen readers.
      </p>

      <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
        <div>
          <Input
            label="Image URL"
            name="coverImageUrl"
            value={value.url}
            onChange={(event) => onChange({ ...value, url: event.target.value })}
            placeholder="https://res.cloudinary.com/... or /uploads/..."
            aria-invalid={Boolean(coverUrlError)}
            aria-describedby={coverUrlError ? "cover-image-url-error" : undefined}
          />
          {coverUrlError ? (
            <p id="cover-image-url-error" role="alert" className="mt-1.5 text-sm text-danger">
              {coverUrlError}
            </p>
          ) : null}
        </div>
        <Input
          label="Image alt text"
          name="coverImageAlt"
          value={value.alt}
          onChange={(event) => onChange({ ...value, alt: event.target.value })}
          placeholder={titleFallback}
        />
      </div>

      {value.url && !coverUrlError && (
        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
          <div className="relative h-40 w-full">
            <Image
              src={value.url}
              alt={value.alt || titleFallback}
              fill
              unoptimized
              className="object-cover"
              sizes="(max-width: 640px) 100vw, 50vw"
            />
          </div>
        </div>
      )}

      <div className="mt-4">
        <p className="text-sm font-semibold text-muted">Uploaded images</p>
        {loading ? (
          <p className="mt-3 text-sm text-muted">Loading uploaded images…</p>
        ) : assets.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No uploads yet. Add images from the Uploads page first.
          </p>
        ) : (
          <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-3">
            {assets.map((asset) => {
              const url = adminText(asset.secure_url ?? asset.url, "");
              const publicId = adminText(asset.public_id, "");
              if (!url) return null;
              const selected = value.url === url;
              return (
                <button
                  key={publicId || url}
                  type="button"
                  onClick={() => select(asset)}
                  aria-pressed={selected}
                  className={`relative overflow-hidden rounded-xl border text-left transition-colors ${
                    selected
                      ? "border-gold bg-gold/10"
                      : "border-line bg-surface hover:border-gold/60"
                  }`}
                >
                  <Image
                    src={url}
                    alt=""
                    width={320}
                    height={200}
                    unoptimized
                    className="h-24 w-full object-cover"
                  />
                  <span className="flex min-w-0 items-center gap-2 px-3 py-2 text-xs text-muted">
                    {selected ? <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> : null}
                    <span className="min-w-0 truncate" title={publicId}>
                      {publicId || "Image"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
