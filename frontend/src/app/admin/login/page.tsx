"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { AdminStateMessage } from "@/components/admin/admin-shell";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminApiError } from "@/lib/admin-api";

export default function AdminLoginPage() {
  const { status, login } = useAdminAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated") router.replace("/admin");
  }, [status, router]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      router.replace("/admin");
    } catch (caught) {
      setError(
        caught instanceof AdminApiError ? caught.message : "Sign-in failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <main id="main" className="container-x flex min-h-screen min-w-0 items-center justify-center py-16">
        <AdminStateMessage title="Checking session" message="Verifying your admin access." />
      </main>
    );
  }

  if (status === "authenticated") {
    return (
      <main id="main" className="container-x flex min-h-screen min-w-0 items-center justify-center py-16">
        <AdminStateMessage title="Signed in" message="Opening the dashboard." />
      </main>
    );
  }

  return (
    <main id="main" className="flex min-h-screen items-center justify-center bg-cream/40 px-4 py-16">
      <div className="min-w-0 w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-soft sm:p-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> Back to site
        </Link>
        <span className="mt-8 grid h-12 w-12 place-items-center rounded-full bg-primary-deep text-gold">
          <LockKeyhole className="h-6 w-6" />
        </span>
        <h1 className="mt-5 break-words font-display text-2xl text-primary sm:text-3xl">Admin sign in</h1>
        <p className="mt-2 text-body text-muted">Use your administrator credentials to continue.</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <Input
            label="Email address"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@example.com"
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
          />
          {error && (
            <p className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {submitting ? "Signing in" : "Sign in"}
          </Button>
        </form>
      </div>
    </main>
  );
}
