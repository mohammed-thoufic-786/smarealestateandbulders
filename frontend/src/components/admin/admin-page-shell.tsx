"use client";

import { AdminGuard } from "./admin-guard";
import { AdminShell } from "./admin-shell";

export function AdminPageShell({ children }: { children: React.ReactNode }) {
  return (
    <AdminGuard>
      <AdminShell>{children}</AdminShell>
    </AdminGuard>
  );
}
