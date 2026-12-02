"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  FileText,
  Images,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Newspaper,
  UserRound,
  X,
} from "lucide-react";
import { useToast } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAdminAuth } from "./admin-auth-provider";

const adminLinks = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/properties", label: "Properties", icon: Building2 },
  { href: "/admin/blog", label: "Blog", icon: Newspaper },
  { href: "/admin/leads", label: "Leads", icon: UserRound },
  { href: "/admin/enquiries", label: "Enquiries", icon: FileText },
  { href: "/admin/uploads", label: "Uploads", icon: Images },
];

function isActiveLink(href: string, pathname: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAdminAuth();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === pathname;

  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  async function onLogout() {
    try {
      await logout();
      toast("Signed out of the admin console.", "success");
      router.replace("/admin/login");
    } catch {
      toast("Sign-out failed. Please try again.", "error");
    }
  }

  return (
    <div className="min-w-0 bg-cream/40">
      <header className="border-b border-line bg-deep text-white">
        <div className="container-x flex min-w-0 items-center justify-between gap-3 px-4 py-4 sm:px-6 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold text-deep">
              <LayoutDashboard className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg leading-tight">SMA Admin</p>
              <p className="truncate text-xs text-cream/70">Protected control console</p>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="hidden min-w-0 text-right lg:block">
              <p className="truncate text-sm font-semibold">{user?.name ?? "Administrator"}</p>
              <p className="truncate text-xs text-gold">{adminTextRole(user?.role)}</p>
            </div>
            <Link
              href="/"
              className="hidden h-10 min-w-0 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-semibold text-cream transition-colors hover:border-gold hover:text-gold sm:inline-flex"
            >
              View site <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={onLogout}
              className="hidden border-white/20 text-cream hover:bg-white/10 hover:text-gold sm:inline-flex"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
            <button
              type="button"
              aria-label="Open admin navigation"
              aria-controls="admin-mobile-nav"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerPath(pathname)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 text-cream transition-colors hover:border-gold hover:text-gold md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
        <nav className="hidden border-t border-white/10 md:block" aria-label="Admin navigation">
          <div className="container-x flex min-w-0 flex-wrap gap-1 px-4 py-2 sm:px-6 md:px-8">
            {adminLinks.map((link) => {
              const Icon = link.icon;
              const active = isActiveLink(link.href, pathname);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-w-0 items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-colors lg:px-4",
                    active ? "bg-gold text-deep" : "text-cream/80 hover:bg-white/10 hover:text-gold",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" /> <span className="truncate">{link.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close admin navigation"
            className="absolute inset-0 h-full w-full bg-deep/70 backdrop-blur-sm"
            onClick={() => setDrawerPath(null)}
          />
          <aside
            id="admin-mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="relative flex h-full w-[min(20rem,88vw)] max-w-full flex-col border-r border-line bg-surface text-primary shadow-lift"
          >
            <div className="flex min-w-0 items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold text-deep">
                  <LayoutDashboard className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-lg leading-tight">SMA Admin</p>
                  <p className="truncate text-xs text-muted">{adminTextRole(user?.role)}</p>
                </div>
              </div>
              <button
                type="button"
                autoFocus
                aria-label="Close navigation"
                onClick={() => setDrawerPath(null)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors hover:border-gold hover:text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label="Mobile admin navigation">
              <div className="space-y-1">
                {adminLinks.map((link) => {
                  const Icon = link.icon;
                  const active = isActiveLink(link.href, pathname);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setDrawerPath(null)}
                      className={cn(
                        "flex min-w-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
                        active ? "bg-gold text-deep" : "text-primary hover:bg-cream hover:text-primary-deep",
                      )}
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span className="truncate">{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </nav>
            <div className="space-y-2 border-t border-line px-4 py-4">
              <Link
                href="/"
                onClick={() => setDrawerPath(null)}
                className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-4 text-sm font-semibold text-primary transition-colors hover:border-gold hover:text-primary-deep"
              >
                <ArrowUpRight className="h-5 w-5 shrink-0" /> View site
              </Link>
              <Button type="button" variant="outline" className="w-full justify-start" onClick={onLogout}>
                <LogOut className="h-5 w-5" /> Sign out
              </Button>
            </div>
          </aside>
        </div>
      ) : null}

      <main id="main" className="container-x min-w-0 px-4 py-8 sm:px-6 sm:py-12 md:px-8">
        {children}
      </main>
    </div>
  );
}

function adminTextRole(role?: string) {
  return role ? role.replaceAll("_", " ") : "Administrator";
}

export function AdminStateMessage({
  title,
  message,
  tone = "info",
}: {
  title: string;
  message: string;
  tone?: "info" | "error";
}) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-3xl border bg-surface p-6 text-center shadow-soft sm:p-8",
        tone === "error" ? "border-danger/30" : "border-line",
      )}
      role={tone === "error" ? "alert" : "status"}
    >
      {tone === "info" && <Loader2 className="mx-auto mb-4 h-6 w-6 animate-spin text-gold" />}
      <h2 className="break-words font-display text-xl text-primary sm:text-2xl">{title}</h2>
      <p className="mt-2 break-words text-body text-muted">{message}</p>
    </div>
  );
}
