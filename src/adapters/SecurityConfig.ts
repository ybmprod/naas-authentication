export interface IntegrationStatus {
  name: string;
  category: string;
  status: "Active" | "Sandbox" | "Configured" | "Disabled" | "Planned";
  note: string;
}

export function getSecurityPosture(): IntegrationStatus[] {
  const webhookConfigured = Boolean(process.env.FRAUD_ENGINE_WEBHOOK_URL?.trim());
  const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
  const posthogConfigured = Boolean(process.env.POSTHOG_API_KEY?.trim());
  const hstsEnabled = process.env.ENABLE_HSTS === "true";

  return [
    {
      name: "OAuth 2.0 / CIBA Gateway",
      category: "Identity",
      status: "Active",
      note: "Short-lived HS256 JWTs with strict per-partner scope intersection.",
    },
    {
      name: "Append-Only Audit Trail",
      category: "Compliance",
      status: "Active",
      note: "Persists SHA-256 and masked MSISDNs only; zero raw secrets logged.",
    },
    {
      name: "Southbound HLR/HSS/BSS Adapter",
      category: "Core Network",
      status: process.env.NETWORK_ADAPTER_MODE === "live" ? "Configured" : "Sandbox",
      note: "Mocked against deterministic MySQL subscriber profiles for local pilot.",
    },
    {
      name: "AI Fraud Engine Webhook Bus",
      category: "Event Stream",
      status: webhookConfigured ? "Configured" : "Sandbox",
      note: webhookConfigured
        ? "External webhook configured with 3s timeout and outbox retry record."
        : "Events queued locally in FraudSignalOutbox until FRAUD_ENGINE_WEBHOOK_URL is set.",
    },
    {
      name: "Transactional Email (Resend)",
      category: "Notifications",
      status: resendConfigured ? "Configured" : "Disabled",
      note: resendConfigured
        ? "Adapter configured; never logs recipient PII."
        : "Safely skipped locally when RESEND_API_KEY / EMAIL_FROM are empty.",
    },
    {
      name: "Product Analytics (PostHog)",
      category: "Telemetry",
      status: posthogConfigured ? "Configured" : "Disabled",
      note: posthogConfigured
        ? "Configured server-side with opaque IDs only."
        : "Disabled by default locally; no external calls made.",
    },
    {
      name: "Admin TOTP / WebAuthn 2FA",
      category: "Account Security",
      status: "Planned",
      note: "Deferred to production rollout; no fake toggle shipped in local pilot.",
    },
    {
      name: "HSTS Header Enforcement",
      category: "Transport",
      status: hstsEnabled ? "Active" : "Disabled",
      note: hstsEnabled
        ? "Enabled behind HTTPS reverse proxy."
        : "Off on local HTTP; set ENABLE_HSTS=true in TLS production.",
    },
    {
      name: "Java Card / STK Applet OTA",
      category: "On-SIM Signing",
      status: "Planned",
      note: "Phase 4 optional cryptographic signing for feature phones.",
    },
  ];
}
