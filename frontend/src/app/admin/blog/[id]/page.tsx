"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Archive, Eye, EyeOff, Loader2, Send, Trash2 } from "lucide-react";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { AdminStateMessage } from "@/components/admin/admin-shell";
import { BlogForm } from "@/components/admin/blog-form";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/app-providers";
import { adminApi, type AdminRecord } from "@/lib/admin-api";
import { adminDate, adminErrorMessage, adminText } from "@/lib/admin-format";

type BlogStatus = "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";

export default function EditBlogPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAdminAuth();
  const { toast } = useToast();
  const [blog, setBlog] = useState<AdminRecord | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [version, setVersion] = useState(0);

  const canWrite = user?.role !== "STAFF";
  const status = adminText(blog?.status, "") as BlogStatus | "";
  const slug = adminText(blog?.slug, "");

  useEffect(() => {
    let active = true;
    adminApi
      .getBlog(params.id)
      .then((record) => {
        if (!active) return;
        setBlog(record);
        setError("");
      })
      .catch((caught) => {
        if (active) setError(adminErrorMessage(caught, "The article could not be loaded."));
      });
    return () => {
      active = false;
    };
  }, [params.id, version]);

  async function act(action: "publish" | "unpublish" | "archive" | "delete") {
    if (!blog) return;
    const title = adminText(blog.title, "this article");

    if (action === "delete" && !window.confirm(`Permanently delete “${title}”? This cannot be undone.`)) {
      return;
    }
    if (action === "archive" && !window.confirm(`Archive “${title}”? It will be hidden from the public blog.`)) {
      return;
    }

    setBusy(action);
    try {
      if (action === "publish") await adminApi.publishBlog(params.id);
      if (action === "unpublish") await adminApi.unpublishBlog(params.id);
      if (action === "archive") await adminApi.archiveBlog(params.id);
      if (action === "delete") {
        await adminApi.deleteBlog(params.id);
        toast("Article deleted.", "success");
        router.push("/admin/blog");
        router.refresh();
        return;
      }
      toast(
        action === "publish"
          ? "Article published."
          : action === "unpublish"
            ? "Article unpublished."
            : "Article archived.",
        "success",
      );
      setVersion((value) => value + 1);
    } catch (caught) {
      toast(adminErrorMessage(caught, "The action could not be completed."), "error");
    } finally {
      setBusy("");
    }
  }

  return (
    <AdminPageShell>
      <div className="min-w-0 space-y-8">
        <AdminPageHeader
          eyebrow="Content"
          title="Edit article"
          description={
            blog
              ? `${adminText(blog.status)} · updated ${adminDate(blog.updatedAt)}${
                  blog.publishedAt ? ` · first published ${adminDate(blog.publishedAt)}` : ""
                }`
              : "Update content, links, SEO and publishing status."
          }
          backHref="/admin/blog"
          backLabel="Back to blog"
          actions={
            blog ? (
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {status === "PUBLISHED" && slug ? (
                  <Link href={`/blog/${slug}`} target="_blank" rel="noreferrer">
                    <Button type="button" variant="outline" size="sm">
                      <Eye className="h-4 w-4" /> View article
                    </Button>
                  </Link>
                ) : null}
                {canWrite && status !== "PUBLISHED" && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void act("publish")}
                    disabled={Boolean(busy)}
                  >
                    {busy === "publish" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Publish
                  </Button>
                )}
                {canWrite && status === "PUBLISHED" && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void act("unpublish")}
                    disabled={Boolean(busy)}
                  >
                    {busy === "unpublish" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                    Unpublish
                  </Button>
                )}
                {canWrite && status !== "ARCHIVED" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void act("archive")}
                    disabled={Boolean(busy)}
                  >
                    {busy === "archive" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Archive className="h-4 w-4" />
                    )}
                    Archive
                  </Button>
                )}
                {canWrite && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => void act("delete")}
                    disabled={Boolean(busy)}
                  >
                    {busy === "delete" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    Delete
                  </Button>
                )}
              </div>
            ) : undefined
          }
        />

        {error ? (
          <AdminStateMessage title="Load failed" message={error} tone="error" />
        ) : !blog ? (
          <AdminStateMessage title="Loading article" message="Fetching the record." />
        ) : (
          <div className="min-w-0 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-8">
            <BlogForm initial={blog} mode="edit" />
          </div>
        )}
      </div>
    </AdminPageShell>
  );
}
