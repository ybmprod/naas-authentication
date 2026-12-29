import Link from "next/link";

export default function EulaPage() {
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-4 py-12 space-y-6">
      <Link href="/" className="text-sm hover:underline" style={{ color: "var(--color-accent)" }}>
        ← Back To Home
      </Link>
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">End User Licence Agreement (EULA)</h1>
        <p className="text-xs font-mono" style={{ color: "var(--color-text-tertiary)" }}>
          Version: 2026-12-v1 · Effective: December 29, 2026
        </p>
      </div>
      <div className="geist-card p-6 space-y-4 text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
        <p>
          <strong style={{ color: "var(--color-text)" }}>1. Grant Of Licence.</strong> Authorised users receive a limited, non-exclusive, revocable licence to access the OpenGate NaaS developer portal, sandbox, and documented API endpoints for evaluation and integration.
        </p>
        <p>
          <strong style={{ color: "var(--color-text)" }}>2. Restrictions.</strong> Users must not attempt to bypass scope checks, probe other partners&apos; records, defeat rate limits, or reverse-engineer simulated subscriber fixtures into unlawful tracking tools.
        </p>
        <p>
          <strong style={{ color: "var(--color-text)" }}>3. No Warranty In Pilot Mode.</strong> Sandbox outputs are provided &ldquo;as is&rdquo; for integration testing only and must not be used alone for live financial authorisation decisions.
        </p>
      </div>
    </main>
  );
}
