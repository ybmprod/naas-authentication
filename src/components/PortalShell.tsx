"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BookOpen,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Play,
  ShieldCheck,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { StatusBadge } from "./StatusBadge";
import { BrandLogo } from "./BrandLogo";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/portal", label: "Overview", shortLabel: "Home", icon: LayoutDashboard },
  { href: "/portal/sandbox", label: "Sandbox", shortLabel: "Sandbox", icon: Play },
  { href: "/portal/credentials", label: "Credentials", shortLabel: "Keys", icon: KeyRound },
  { href: "/portal/docs", label: "Api Docs", shortLabel: "Docs", icon: BookOpen },
  { href: "/portal/logs", label: "Audit Logs", shortLabel: "Logs", icon: Activity },
  { href: "/portal/admin", label: "Admin Console", shortLabel: "Admin", icon: ShieldCheck, adminOnly: true },
];

export function PortalShell({
  user,
  children,
}: {
  user: { fullName: string; email: string; role: "PARTNER" | "ADMIN" };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || user.role === "ADMIN");

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen md:flex" style={{ background: "var(--color-bg)" }}>
      <aside
        className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:justify-between border-r p-4 sticky top-0 h-screen"
        style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
      >
        <div className="space-y-6">
          <Link href="/portal" className="flex items-center gap-2.5 px-2">
            <BrandLogo size={26} framed />
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight leading-none">OpenGate NaaS</div>
              <div className="mt-1">
                <StatusBadge value="Sandbox" />
              </div>
            </div>
          </Link>

          <nav aria-label="Portal Navigation" className="space-y-1">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 rounded-md px-2.5 min-h-[40px] text-sm font-medium transition-colors"
                  style={{
                    background: active ? "var(--color-surface-active)" : "transparent",
                    color: active ? "var(--color-text)" : "var(--color-text-secondary)",
                  }}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t pt-4" style={{ borderColor: "var(--color-border)" }}>
          <div className="px-2">
            <div className="truncate text-sm font-medium">{user.fullName}</div>
            <div className="truncate text-xs" style={{ color: "var(--color-text-tertiary)" }}>
              {user.email}
            </div>
          </div>
          <div className="flex items-center justify-between px-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign Out"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium"
              style={{
                color: "var(--color-text-secondary)",
                boxShadow: "0 0 0 1px var(--color-border)",
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      <header
        className="flex md:hidden items-center justify-between border-b px-4 h-14 sticky top-0 z-20"
        style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
      >
        <Link href="/portal" className="flex items-center gap-2">
          <BrandLogo size={22} framed />
          <span className="text-sm font-semibold tracking-tight">OpenGate NaaS</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign Out"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md"
            style={{ boxShadow: "0 0 0 1px var(--color-border)" }}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main id="main-content" className="flex-1 min-w-0 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex md:hidden border-t"
        style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
      >
        {visibleItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-1 flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-medium"
              style={{ color: active ? "var(--color-text)" : "var(--color-text-tertiary)" }}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
