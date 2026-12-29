import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-4 py-12 space-y-6">
      <Link href="/" className="text-sm hover:underline" style={{ color: "var(--color-accent)" }}>
        ← Back To Home
      </Link>
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
        <p className="text-xs font-mono" style={{ color: "var(--color-text-tertiary)" }}>
          Version: 2026-12-v1 · Effective: December 29, 2026
        </p>
      </div>
      <div className="geist-card p-6 space-y-4 text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
        <p>
          <strong style={{ color: "var(--color-text)" }}>1. Data Minimisation.</strong> Portal accounts store name, organization, work email, bcrypt-hashed password, and explicit legal acceptance timestamp/version. API audit logs and fraud-engine outbox events store only SHA-256 hashed and masked phone identifiers — never raw MSISDNs or client secrets.
        </p>
        <p>
          <strong style={{ color: "var(--color-text)" }}>2. Cookies &amp; Sessions.</strong> One essential <code className="font-mono">httpOnly</code> session cookie keeps signed-in users authenticated. No advertising or cross-site tracking cookies are used.
        </p>
        <p>
          <strong style={{ color: "var(--color-text)" }}>3. Third-Party Processors.</strong> External analytics (PostHog) and transactional email (Resend) are disabled by default in local sandbox mode. If enabled in production, they must be configured with opaque IDs and disclosed here before launch.
        </p>
        <p>
          <strong style={{ color: "var(--color-text)" }}>4. Regulatory Alignment.</strong> Designed with data-residency and minimisation principles aligned to the Zimbabwe Cyber and Data Protection Act. Legal counsel should review retention timelines before production go-live.
        </p>
      </div>
    </main>
  );
}
