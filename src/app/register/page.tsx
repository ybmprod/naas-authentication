"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandLogo } from "@/components/BrandLogo";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [sector, setSector] = useState("Banking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!termsAccepted) {
      setError("Please accept the Terms Of Service, EULA, and Privacy Policy to continue.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          organizationName,
          sector,
          email,
          password,
          termsAccepted,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.message ?? "Unable to create account.");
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

  return (
    <div className="min-h-screen flex flex-col justify-between p-4" style={{ background: "var(--color-bg)" }}>
      <header className="mx-auto flex w-full max-w-md items-center justify-between py-2">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
          <BrandLogo size={24} framed />
          OpenGate NaaS
        </Link>
        <ThemeToggle />
      </header>

      <main id="main-content" className="mx-auto w-full max-w-md my-6">
        <div className="geist-card p-6 md:p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Create Partner Account</h1>
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
              Provision an isolated sandbox workspace for CAMARA fraud and silent-auth APIs.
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
              <label htmlFor="fullName" className="block text-sm font-medium">
                Full Name
              </label>
              <input
                id="fullName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={loading}
                className="geist-input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="organizationName" className="block text-sm font-medium">
                Organization Name
              </label>
              <input
                id="organizationName"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                disabled={loading}
                className="geist-input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sector" className="block text-sm font-medium">
                Sector
              </label>
              <select
                id="sector"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                disabled={loading}
                className="geist-input"
              >
                <option value="Banking">Banking</option>
                <option value="Fintech">Fintech</option>
                <option value="Insurance">Insurance</option>
                <option value="Lending">Lending</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-medium">
                Work Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="geist-input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-sm font-medium">
                Password (8+ Characters)
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="geist-input"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                disabled={loading}
                className="mt-0.5 h-4 w-4 shrink-0"
              />
              <span style={{ color: "var(--color-text-secondary)" }}>
                I accept the{" "}
                <Link href="/legal/terms" className="underline">Terms Of Service</Link>,{" "}
                <Link href="/legal/eula" className="underline">Software EULA</Link>, and{" "}
                <Link href="/legal/privacy" className="underline">Privacy Policy</Link> (version 2026-12-v1).
              </span>
            </label>

            <button type="submit" disabled={loading} className="geist-btn-primary w-full text-sm">
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className="text-center text-sm" style={{ color: "var(--color-text-secondary)" }}>
            Already registered?{" "}
            <Link href="/login" className="font-medium hover:underline" style={{ color: "var(--color-accent)" }}>
              Sign In
            </Link>
          </p>
        </div>
      </main>

      <footer className="mx-auto py-3 text-xs" style={{ color: "var(--color-text-tertiary)" }}>
        OpenGate NaaS · Sandbox Environment
      </footer>
    </div>
  );
}
