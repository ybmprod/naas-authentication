import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, ShieldAlert, Zap } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { StatusBadge } from "@/components/StatusBadge";
import { BrandLogo } from "@/components/BrandLogo";

const API_MATRIX = [
  {
    name: "Silent Number Verification",
    endpoint: "POST /number-verification/v2/verify",
    scope: "number-verification:verify:read",
    phase: "Active",
    summary: "Match active network session against plain E.164 or SHA-256 MSISDN without sending an SMS OTP.",
  },
  {
    name: "SIM Swap Detection",
    endpoint: "POST /sim-swap/v2/check",
    scope: "sim-swap:check",
    phase: "Active",
    summary: "Detect whether a SIM card changed inside a configurable maxAge window (1–2400 hours).",
  },
  {
    name: "SIM Swap Timestamp",
    endpoint: "POST /sim-swap/v2/retrieve-date",
    scope: "sim-swap:retrieve-date",
    phase: "Active",
    summary: "Retrieve the ISO-8601 timestamp of the latest SIM change for high-value transfer checks.",
  },
  {
    name: "Number Recycling",
    endpoint: "POST /number-recycling/v1/check",
    scope: "number-recycling:check",
    phase: "Active",
    summary: "Verify whether the subscriber behind a phone number changed after a supplied reference date.",
  },
  {
    name: "KYC Tenure",
    endpoint: "POST /kyc-tenure/v1/check",
    scope: "kyc-tenure:check",
    phase: "Active",
    summary: "Check contract continuity and subscriber tenure months with advisory risk scoring.",
  },
  {
    name: "On-SIM STK Signing",
    endpoint: "OTA Java Card Applet",
    scope: "Phase 4 Roadmap",
    phase: "Planned",
    summary: "Optional cryptographic approval on SIM for feature phones and high-value transactions.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--color-bg)" }}>
      <header
        className="sticky top-0 z-20 border-b"
        style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo size={28} framed />
            <span className="text-sm font-semibold tracking-tight">OpenGate NaaS</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex min-h-[38px] items-center rounded-md px-3 text-sm font-medium"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="geist-btn-primary inline-flex min-h-[38px] items-center px-3.5 text-sm"
            >
              Start Sandbox
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge value="Sandbox" />
                <span className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                  GSMA Open Gateway &amp; CAMARA-Aligned Local Pilot
                </span>
              </div>
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-[1.08]">
                Network-Layer Fraud Signals And Silent Authentication For Banks.
              </h1>
              <p className="text-base md:text-lg leading-relaxed max-w-xl" style={{ color: "var(--color-text-secondary)" }}>
                Replace interceptable SMS OTPs with operator-grade Number Verification, SIM Swap, Number Recycling, and KYC Tenure APIs behind a metered, privacy-first OAuth 2.0 gateway.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/register"
                  className="geist-btn-primary inline-flex items-center gap-2 px-5 text-sm"
                >
                  Open Developer Portal
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="geist-btn-secondary inline-flex items-center px-5 text-sm"
                >
                  Sign In To Sandbox
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="geist-card overflow-hidden">
                <div
                  className="flex items-center justify-between border-b px-4 py-3 text-xs"
                  style={{ background: "var(--color-surface-subtle)", borderColor: "var(--color-border)" }}
                >
                  <span className="font-mono font-medium">POST /sim-swap/v2/check</span>
                  <StatusBadge value="Deny" />
                </div>
                <pre className="p-4 text-xs leading-relaxed overflow-x-auto font-mono">
{`// Request (Bearer JWT, scope: sim-swap:check)
{
  "phoneNumber": "+263771234102",
  "maxAge": 48
}

// Response 200 OK · 19ms · Audited (hashed MSISDN)
{
  "swapped": true
}

// Emitted Outbox Signal -> AI Fraud Engine
{
  "eventType": "naas.sim_swap.detected",
  "riskScore": 90,
  "decision": "Deny"
}`}
                </pre>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
          <div className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20 space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">Standardised API Surface</h2>
              <p className="text-sm md:text-base" style={{ color: "var(--color-text-secondary)" }}>
                Read-only control-plane signals. Every call enforces least-privilege scopes, rate limiting, metering, and append-only audit logs with masked identifiers.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {API_MATRIX.map((api) => (
                <div key={api.name} className="geist-card p-5 space-y-3" style={{ background: "var(--color-bg)" }}>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold">{api.name}</h3>
                    <StatusBadge value={api.phase} />
                  </div>
                  <p className="font-mono text-xs break-all" style={{ color: "var(--color-text-secondary)" }}>
                    {api.endpoint}
                  </p>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                    {api.summary}
                  </p>
                  <div className="pt-1 font-mono text-xs" style={{ color: "var(--color-text-tertiary)" }}>
                    Scope: {api.scope}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="geist-card p-6 space-y-2">
              <Lock className="h-5 w-5" style={{ color: "var(--color-text)" }} />
              <h3 className="text-base font-semibold">Least-Privilege Gateway</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                OAuth 2.0 Client Credentials and OIDC CIBA back-channel silent authentication issue short-lived scoped JWTs per partner backend.
              </p>
            </div>
            <div className="geist-card p-6 space-y-2">
              <ShieldAlert className="h-5 w-5" style={{ color: "var(--color-text)" }} />
              <h3 className="text-base font-semibold">Privacy-First Auditing</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                Audit records and fraud-engine outbox events persist SHA-256 hashes and masked MSISDNs only — never raw secrets or unneeded PII.
              </p>
            </div>
            <div className="geist-card p-6 space-y-2">
              <Zap className="h-5 w-5" style={{ color: "var(--color-text)" }} />
              <h3 className="text-base font-semibold">Honest Local Sandbox</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                Southbound HLR/HSS lookups are mocked deterministically for local testing. Live telco connectors, 2FA, and STK OTA are clearly flagged as Planned.
              </p>
            </div>
          </div>
          <div className="mt-8 geist-card p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" style={{ color: "var(--color-success-fg)" }} />
              <span style={{ color: "var(--color-text-secondary)" }}>
                Sandbox demo partner seeded cleanly. Sign in at <strong style={{ color: "var(--color-text)" }}>/login</strong> with your partner or operator account to explore live endpoints.
              </span>
            </div>
            <Link href="/portal/docs" className="text-sm font-medium whitespace-nowrap" style={{ color: "var(--color-accent)" }}>
              Explore Api Docs →
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t py-8" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between md:px-6 text-xs" style={{ color: "var(--color-text-tertiary)" }}>
          <div>OpenGate NaaS · Local Sandbox Build · Version 2026-12-v1</div>
          <nav aria-label="Legal Navigation" className="flex flex-wrap gap-5">
            <Link href="/legal/terms" className="hover:underline">Terms Of Service</Link>
            <Link href="/legal/eula" className="hover:underline">Software EULA</Link>
            <Link href="/legal/privacy" className="hover:underline">Privacy Policy</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
