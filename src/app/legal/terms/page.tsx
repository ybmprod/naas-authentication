import Link from "next/link";

export default function TermsPage() {
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-4 py-12 space-y-6">
      <Link href="/" className="text-sm hover:underline" style={{ color: "var(--color-accent)" }}>
        ← Back To Home
      </Link>
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Terms Of Service</h1>
        <p className="text-xs font-mono" style={{ color: "var(--color-text-tertiary)" }}>
          Version: 2026-12-v1 · Effective: December 29, 2026
        </p>
      </div>
      <div className="geist-card p-6 space-y-4 text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
        <p>
          <strong style={{ color: "var(--color-text)" }}>1. Local Sandbox Pilot Notice.</strong> This instance of OpenGate NaaS runs in local sandbox mode against synthetic subscriber fixtures. It is not connected to a live mobile network operator core, HLR/HSS, payment rail, or production billing processor.
        </p>
        <p>
          <strong style={{ color: "var(--color-text)" }}>2. Authorised Use.</strong> Partner organizations may only request CAMARA scopes required for legitimate fraud prevention, silent authentication, and KYC verification under applicable lawful basis.
        </p>
        <p>
          <strong style={{ color: "var(--color-text)" }}>3. Credentials &amp; Auditing.</strong> Partners must protect client secrets and rotate credentials immediately if compromised. Every API call is recorded in an append-only audit trail.
        </p>
        <p>
          <strong style={{ color: "var(--color-text)" }}>4. Commercial Readiness.</strong> Operators must review these terms with local legal counsel prior to connecting live subscriber data or charging partners for usage.
        </p>
      </div>
    </main>
  );
}
