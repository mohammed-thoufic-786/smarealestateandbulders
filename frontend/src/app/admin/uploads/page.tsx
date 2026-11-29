"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { AdminStateMessage } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/providers/app-providers";
import {
  adminApi,
  uploadToCloudinary,
  type AdminRecord,
} from "@/lib/admin-api";
import { adminDate, adminErrorMessage, adminText } from "@/lib/admin-format";

function formatBytes(value: unknown): string {
  const bytes = typeof value === "number" ? value : 0;
  if (bytes <= 0) return "—";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AdminUploadsPage() {
  const { user } = useAdminAuth();
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [items, setItems] = useState<AdminRecord[]>([]);
  const [nextCursor, setNextCursor] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async (cursor?: string, append = false) => {
    try {
      const result = await adminApi.listUploads(cursor);
      setItems((current) => (append ? [...current, ...result.items] : result.items));
      setNextCursor(result.nextCursor ?? "");
      setError("");
    } catch (caught) {
      setError(adminErrorMessage(caught, "Uploads could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminApi
      .listUploads()
      .then((result) => {
        if (!active) return;
        setItems(result.items);
        setNextCursor(result.nextCursor ?? "");
        setError("");
      })
      .catch((caught) => {
        if (active) setError(adminErrorMessage(caught, "Uploads could not be loaded."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function onUpload(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      toast("Choose an image first.", "error");
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast("Only image files are allowed.", "error");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast("Images must be 10 MB or smaller.", "error");
      return;
    }
    setUploading(true);
    try {
      const signed = await adminApi.signUpload(file);
      await uploadToCloudinary(file, signed);
      setFile(null);
      toast("Image uploaded to Cloudinary.", "success");
      await load();
    } catch (caught) {
      toast(adminErrorMessage(caught, "Upload failed."), "error");
    } finally {
      setUploading(false);
    }
  }

  async function onDelete(publicId: string) {
    if (!window.confirm(`Delete ${publicId} from Cloudinary?`)) return;
    setDeleting(publicId);
    try {
      await adminApi.deleteUpload(publicId);
      toast("Image deleted.", "success");
      await load();
    } catch (caught) {
      toast(adminErrorMessage(caught, "Delete failed."), "error");
    } finally {
      setDeleting("");
    }
  }

  return (
    <AdminPageShell>
      <div className="min-w-0 space-y-8">
        <AdminPageHeader
          eyebrow="Media"
          title="Uploads"
          description="Upload images to Cloudinary and reuse them in property listings."
        />

        <form
          onSubmit={onUpload}
          className="grid min-w-0 gap-5 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"
        >
          <div className="min-w-0">
            <label htmlFor="upload-file" className="mb-1.5 block text-sm font-semibold text-muted">
              Image file
            </label>
            <input
              id="upload-file"
              name="file"
              type="file"
              accept="image/*"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="w-full min-w-0 rounded-xl border border-line bg-cream/40 px-4 py-3 text-body text-primary file:mr-3 file:shrink-0 file:rounded-full file:border-0 file:bg-primary-deep file:px-3 file:py-2 file:text-white sm:file:px-4"
            />
            {file ? (
              <p className="mt-2 break-all text-sm text-muted">
                {file.name} · {Math.ceil(file.size / 1024)} KB
              </p>
            ) : null}
          </div>
          <Button type="submit" size="lg" disabled={uploading || !file} className="w-full lg:w-auto">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            {uploading ? "Uploading" : "Upload image"}
          </Button>
          <div className="min-w-0 lg:col-span-2">
            <Input
              name="upload-note"
              value="Images are signed on the server. The API secret is never exposed to the browser."
              readOnly
              className="min-w-0 border-none bg-transparent px-0 text-sm text-muted"
            />
          </div>
        </form>

        {error && <AdminStateMessage title="Load failed" message={error} tone="error" />}
        {loading ? (
          <AdminStateMessage title="Loading uploads" message="Fetching images from Cloudinary." />
        ) : items.length === 0 ? (
          <AdminStateMessage title="No uploads yet" message="Upload an image to get started." />
        ) : (
          <div className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const url = adminText(item.secure_url ?? item.url, "");
              const publicId = adminText(item.public_id);
              return (
                <article
                  key={publicId}
                  className="min-w-0 overflow-hidden rounded-3xl border border-line bg-surface shadow-soft"
                >
                  {url ? (
                    <Image
                      src={url}
                      alt=""
                      width={480}
                      height={320}
                      unoptimized
                      className="h-40 w-full bg-cream object-cover sm:h-44"
                    />
                  ) : null}
                  <div className="min-w-0 space-y-2 p-5">
                    <p className="break-all font-semibold text-primary" title={publicId}>
                      {publicId}
                    </p>
                    <p className="break-words text-sm text-muted">
                      {adminText(item.width)} × {adminText(item.height)} · {formatBytes(item.bytes)}
                    </p>
                    <p className="break-words text-xs text-muted">{adminDate(item.createdAt)}</p>
                    {user?.role !== "STAFF" ? (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => onDelete(publicId)}
                        disabled={deleting === publicId}
                        className="w-full sm:w-auto"
                      >
                        {deleting === publicId ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {nextCursor ? (
          <div className="flex min-w-0 justify-center">
            <Button
              type="button"
              variant="outline"
              onClick={() => void load(nextCursor, true)}
              className="w-full sm:w-auto"
            >
              Load more
            </Button>
          </div>
        ) : null}
      </div>
    </AdminPageShell>
  );
}
