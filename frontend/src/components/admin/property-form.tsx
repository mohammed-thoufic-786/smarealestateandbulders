"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/providers/app-providers";
import {
  adminApi,
  type AdminPayload,
  type AdminRecord,
} from "@/lib/admin-api";
import { adminErrorMessage, adminText } from "@/lib/admin-format";

interface PropertyImageInput {
  url: string;
  publicId?: string;
  alt?: string;
  width?: number;
  height?: number;
  order: number;
  isFeatured: boolean;
}

interface FormState {
  title: string;
  slug: string;
  description: string;
  propertyType: string;
  listingType: string;
  price: string;
  priceUnit: string;
  location: string;
  city: string;
  state: string;
  address: string;
  landArea: string;
  areaUnit: string;
  bedrooms: string;
  bathrooms: string;
  facing: string;
  amenities: string;
  featuredImage: string;
  propertyStatus: string;
  publicationStatus: string;
  featured: boolean;
  seoTitle: string;
  seoDescription: string;
}

const propertyTypes = ["PLOT", "VILLA", "HOUSE", "APARTMENT", "COMMERCIAL", "LAND"];
const listingTypes = ["SALE", "RENT", "LEASE"];
const priceUnits = ["TOTAL", "PER_SQFT", "PER_MONTH"];
const areaUnits = ["SQFT", "SQ_METERS", "ACRES", "CENTS"];
const facingDirections = ["NORTH", "SOUTH", "EAST", "WEST", "NORTH_EAST", "NORTH_WEST", "SOUTH_EAST", "SOUTH_WEST"];
const propertyStatuses = ["AVAILABLE", "SOLD", "RENTED", "RESERVED", "UNDER_OFFER", "UNAVAILABLE"];
const publicationStatuses = ["DRAFT", "PUBLISHED", "ARCHIVED"];

function raw(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

function initialState(record?: AdminRecord): FormState {
  return {
    title: raw(record?.title),
    slug: raw(record?.slug),
    description: raw(record?.description),
    propertyType: raw(record?.propertyType) || "PLOT",
    listingType: raw(record?.listingType) || "SALE",
    price: raw(record?.price),
    priceUnit: raw(record?.priceUnit) || "TOTAL",
    location: raw(record?.location),
    city: raw(record?.city),
    state: raw(record?.state) || "Tamil Nadu",
    address: raw(record?.address),
    landArea: raw(record?.landArea),
    areaUnit: raw(record?.areaUnit) || "SQFT",
    bedrooms: raw(record?.bedrooms),
    bathrooms: raw(record?.bathrooms),
    facing: raw(record?.facing),
    amenities: Array.isArray(record?.amenities) ? record.amenities.map(raw).join(", ") : "",
    featuredImage: raw(record?.featuredImage),
    propertyStatus: raw(record?.propertyStatus) || "AVAILABLE",
    publicationStatus: raw(record?.publicationStatus) || "DRAFT",
    featured: record?.featured === true,
    seoTitle: raw(record?.seoTitle),
    seoDescription: raw(record?.seoDescription),
  };
}

function initialImages(record?: AdminRecord): PropertyImageInput[] {
  if (!Array.isArray(record?.images)) return [];
  return record.images.flatMap((item): PropertyImageInput[] => {
    if (!item || typeof item !== "object") return [];
    const image = item as AdminRecord;
    const url = raw(image.url);
    if (!url) return [];
    return [
      {
        url,
        publicId: raw(image.publicId) || undefined,
        alt: raw(image.alt) || undefined,
        width: typeof image.width === "number" ? image.width : undefined,
        height: typeof image.height === "number" ? image.height : undefined,
        order: typeof image.order === "number" ? image.order : 0,
        isFeatured: image.isFeatured === true,
      },
    ];
  });
}

function optionalNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function UploadPicker({
  value,
  onChange,
}: {
  value: PropertyImageInput[];
  onChange: (images: PropertyImageInput[]) => void;
}) {
  const [assets, setAssets] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);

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

  function toggle(asset: AdminRecord) {
    const url = adminText(asset.secure_url ?? asset.url, "");
    const publicId = adminText(asset.public_id, "");
    if (!url) return;
    const exists = value.some((image) => image.url === url);
    const next = exists
      ? value.filter((image) => image.url !== url)
      : [
          ...value,
          {
            url,
            publicId: publicId || undefined,
            alt: adminText(asset.alt, "") || publicId,
            width: typeof asset.width === "number" ? asset.width : undefined,
            height: typeof asset.height === "number" ? asset.height : undefined,
            order: value.length,
            isFeatured: value.length === 0,
          },
        ];
    onChange(next.map((image, index) => ({ ...image, order: index })));
  }

  return (
    <div className="min-w-0 rounded-2xl border border-line bg-cream/30 p-5">
      <div className="flex items-center gap-2">
        <ImagePlus className="h-5 w-5 text-gold" />
        <p className="font-semibold text-primary">Property images</p>
      </div>
      <p className="mt-1 text-sm text-muted">Choose images from Cloudinary. The first selected image is featured by default.</p>
      {loading ? (
        <p className="mt-4 text-sm text-muted">Loading uploaded images…</p>
      ) : assets.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No uploads yet. Add images from the Uploads page first.</p>
      ) : (
        <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => {
            const url = adminText(asset.secure_url ?? asset.url, "");
            const publicId = adminText(asset.public_id, "");
            const selected = value.some((image) => image.url === url);
            if (!url) return null;
            return (
              <button
                key={publicId || url}
                type="button"
                onClick={() => toggle(asset)}
                aria-pressed={selected}
                className={`relative overflow-hidden rounded-xl border text-left transition-colors ${
                  selected ? "border-gold bg-gold/10" : "border-line bg-surface hover:border-gold/60"
                }`}
              >
                <Image src={url} alt="" width={320} height={200} unoptimized className="h-24 w-full object-cover sm:h-28" />
                <span className="flex min-w-0 items-center gap-2 px-3 py-2 text-xs text-muted">
                  {selected ? <Check className="h-4 w-4 shrink-0 text-primary" /> : null}
                  <span className="min-w-0 truncate" title={publicId}>{publicId}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
      {value.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {value.map((image) => (
            <button
              key={image.url}
              type="button"
              onClick={() => onChange(value.filter((item) => item.url !== image.url).map((item, index) => ({ ...item, order: index })))}
              className="inline-flex max-w-full items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted hover:border-danger hover:text-danger"
            >
              <Trash2 className="h-3 w-3 shrink-0" />
              <span className="min-w-0 truncate" title={image.publicId ?? "Image"}>{image.publicId ?? "Image"}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function PropertyForm({ initial, mode }: { initial?: AdminRecord; mode: "create" | "edit" }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(() => initialState(initial));
  const [images, setImages] = useState<PropertyImageInput[]>(() => initialImages(initial));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const payload: AdminPayload = {
      title: form.title.trim(),
      description: form.description.trim(),
      propertyType: form.propertyType,
      listingType: form.listingType,
      price: Number(form.price),
      priceUnit: form.priceUnit,
      location: form.location.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      address: form.address.trim(),
      areaUnit: form.areaUnit,
      amenities: form.amenities
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      images,
      propertyStatus: form.propertyStatus,
      publicationStatus: form.publicationStatus,
      featured: form.featured,
    };
    const optionalStrings: Array<[string, string]> = [
      ["slug", form.slug],
      ["facing", form.facing],
      ["featuredImage", form.featuredImage],
      ["seoTitle", form.seoTitle],
      ["seoDescription", form.seoDescription],
    ];
    for (const [key, value] of optionalStrings) {
      if (value.trim()) payload[key] = value.trim();
    }
    const optionalNumbers: Array<[string, string]> = [
      ["landArea", form.landArea],
      ["bedrooms", form.bedrooms],
      ["bathrooms", form.bathrooms],
    ];
    for (const [key, value] of optionalNumbers) {
      const parsed = optionalNumber(value);
      if (parsed !== undefined) payload[key] = parsed;
    }

    try {
      if (mode === "edit" && initial?.id) {
        await adminApi.updateProperty(String(initial.id), payload);
        toast("Property updated.", "success");
      } else {
        await adminApi.createProperty(payload);
        toast("Property created.", "success");
      }
      router.push("/admin/properties");
      router.refresh();
    } catch (caught) {
      setError(adminErrorMessage(caught, "The property could not be saved."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-2">
        <Input label="Title" name="title" required value={form.title} onChange={(e) => update("title", e.target.value)} />
        <Input label="Slug (optional)" name="slug" value={form.slug} onChange={(e) => update("slug", e.target.value)} hint="Leave blank to generate from the title." />
        <Select label="Property type" name="propertyType" value={form.propertyType} onChange={(e) => update("propertyType", e.target.value)}>
          {propertyTypes.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <Select label="Listing type" name="listingType" value={form.listingType} onChange={(e) => update("listingType", e.target.value)}>
          {listingTypes.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <Input label="Price" name="price" type="number" min="0" required value={form.price} onChange={(e) => update("price", e.target.value)} />
        <Select label="Price unit" name="priceUnit" value={form.priceUnit} onChange={(e) => update("priceUnit", e.target.value)}>
          {priceUnits.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <Input label="Location" name="location" required value={form.location} onChange={(e) => update("location", e.target.value)} />
        <Input label="City" name="city" required value={form.city} onChange={(e) => update("city", e.target.value)} />
        <Input label="State" name="state" required value={form.state} onChange={(e) => update("state", e.target.value)} />
        <Input label="Address" name="address" required value={form.address} onChange={(e) => update("address", e.target.value)} />
        <Input label="Land area" name="landArea" type="number" min="0" value={form.landArea} onChange={(e) => update("landArea", e.target.value)} />
        <Select label="Area unit" name="areaUnit" value={form.areaUnit} onChange={(e) => update("areaUnit", e.target.value)}>
          {areaUnits.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <Input label="Bedrooms" name="bedrooms" type="number" min="0" value={form.bedrooms} onChange={(e) => update("bedrooms", e.target.value)} />
        <Input label="Bathrooms" name="bathrooms" type="number" min="0" value={form.bathrooms} onChange={(e) => update("bathrooms", e.target.value)} />
        <Select label="Facing" name="facing" value={form.facing} onChange={(e) => update("facing", e.target.value)}>
          <option value="">Not specified</option>
          {facingDirections.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <Input label="Amenities" name="amenities" value={form.amenities} onChange={(e) => update("amenities", e.target.value)} hint="Comma-separated." />
        <Input label="Featured image URL" name="featuredImage" type="url" value={form.featuredImage} onChange={(e) => update("featuredImage", e.target.value)} />
        <Select label="Property status" name="propertyStatus" value={form.propertyStatus} onChange={(e) => update("propertyStatus", e.target.value)}>
          {propertyStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <Select label="Publication status" name="publicationStatus" value={form.publicationStatus} onChange={(e) => update("publicationStatus", e.target.value)}>
          {publicationStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
        <Input label="SEO title" name="seoTitle" value={form.seoTitle} onChange={(e) => update("seoTitle", e.target.value)} />
        <Input label="SEO description" name="seoDescription" value={form.seoDescription} onChange={(e) => update("seoDescription", e.target.value)} />
      </div>

      <Textarea label="Description" name="description" required minLength={10} value={form.description} onChange={(e) => update("description", e.target.value)} />

      <label className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
        <input type="checkbox" checked={form.featured} onChange={(e) => update("featured", e.target.checked)} className="h-4 w-4 accent-[#C6A052]" />
        Feature this property
      </label>

      <UploadPicker value={images} onChange={setImages} />

      {error && <p className="break-words rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger [overflow-wrap:anywhere]" role="alert">{error}</p>}

      <div className="grid min-w-0 gap-3 sm:flex sm:flex-wrap">
        <Button type="submit" size="lg" disabled={saving} className="w-full sm:w-auto">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {saving ? "Saving" : mode === "edit" ? "Save changes" : "Create property"}
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={() => router.push("/admin/properties")} className="w-full sm:w-auto">
          Cancel
        </Button>
      </div>
    </form>
  );
}
