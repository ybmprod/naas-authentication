"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, UserCheck, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandLogo } from "@/components/BrandLogo";

const IS_SANDBOX_DEV = process.env.NODE_ENV !== "production";

const DEMO_ACCOUNTS = [
  {
    label: "Partner Account",
    roleNote: "Zambezi Digital Bank",
    email: "developer@zambezibank.local",
    password: "BankDemo!2026",
    icon: UserCheck,
  },
  {
    label: "Admin Account",
    roleNote: "Operator Console",
    email: "admin@opengate.local",
    password: "AdminPass!2026",
    icon: ShieldCheck,
  },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.message ?? "Invalid email or password.");
        return;
      }
      router.push("/portal");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillAccount(demoEmail: string, demoPassword: string) {
    setError(null);
    setEmail(demoEmail);
    setPassword(demoPassword);
  }

  return (
    <div className="min-h-screen flex flex-col justify-between p-4" style={{ background: "var(--color-bg)" }}>
      <header className="mx-auto flex w-full max-w-md items-center justify-between py-2">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
          <BrandLogo size={24} framed />
          OpenGate NaaS
        </Link>
        <ThemeToggle />
      </header>

      <main id="main-content" className="mx-auto w-full max-w-md my-8">
        <div className="geist-card p-6 md:p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Sign In</h1>
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
              Access your partner API credentials, sandbox, and audit trail.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border p-3 text-sm"
              style={{
                background: "var(--color-danger-bg)",
                borderColor: "var(--color-danger-border)",
                color: "var(--color-danger-fg)",
              }}
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-medium">
                Work Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="geist-input"
                placeholder="name@company.com"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-sm font-medium">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="geist-input"
              />
            </div>

            <button type="submit" disabled={loading} className="geist-btn-primary w-full text-sm">
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>

          {IS_SANDBOX_DEV && (
            <div className="space-y-2.5 border-t pt-4" style={{ borderColor: "var(--color-border)" }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                  Quick-Fill Test Accounts
                </span>
                <span
                  className="rounded border px-1.5 py-0.5 text-[11px] font-medium"
                  style={{
                    color: "var(--color-warning-fg)",
                    background: "var(--color-warning-bg)",
                    borderColor: "var(--color-warning-border)",
                  }}
                >
                  Dev Only
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((account) => {
                  const Icon = account.icon;
                  return (
                    <button
                      key={account.email}
                      type="button"
                      disabled={loading}
                      onClick={() => fillAccount(account.email, account.password)}
                      className="geist-btn-secondary flex items-center gap-2 px-3 py-2 text-left"
                    >
                      <Icon className="h-4 w-4 shrink-0" style={{ color: "var(--color-text-secondary)" }} />
                      <span className="min-w-0">
                        <span className="block text-xs font-medium leading-tight">{account.label}</span>
                        <span className="block truncate text-[11px]" style={{ color: "var(--color-text-tertiary)" }}>
                          {account.roleNote}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="text-center text-sm" style={{ color: "var(--color-text-secondary)" }}>
            New partner?{" "}
            <Link href="/register" className="font-medium hover:underline" style={{ color: "var(--color-accent)" }}>
              Create Sandbox Account
            </Link>
          </p>
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-md justify-center gap-4 py-3 text-xs" style={{ color: "var(--color-text-tertiary)" }}>
        <Link href="/legal/terms" className="hover:underline">Terms</Link>
        <Link href="/legal/eula" className="hover:underline">EULA</Link>
        <Link href="/legal/privacy" className="hover:underline">Privacy</Link>
      </footer>
    </div>
  );
}
