"use client";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { BlogForm } from "@/components/admin/blog-form";

export default function NewBlogPage() {
  return (
    <AdminPageShell>
      <div className="min-w-0 space-y-8">
        <AdminPageHeader
          eyebrow="Content"
          title="New article"
          description="Write the article, plan internal links and set the publishing schedule."
          backHref="/admin/blog"
          backLabel="Back to blog"
        />
        <div className="min-w-0 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-8">
          <BlogForm mode="create" />
        </div>
      </div>
    </AdminPageShell>
  );
}
