"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAdminAuth } from "./admin-auth-provider";
import { AdminStateMessage } from "./admin-shell";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { status } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/admin/login");
  }, [status, router]);

  if (status !== "authenticated") {
    return (
      <main id="main" className="container-x flex min-h-screen items-center justify-center py-16">
        <AdminStateMessage
          title={status === "loading" ? "Checking session" : "Redirecting"}
          message="Preparing your admin console."
        />
      </main>
    );
  }

  return <>{children}</>;
}
