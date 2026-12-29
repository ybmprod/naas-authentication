"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Play } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

interface SubscriberProfile {
  id: string;
  label: string;
  scenarioNote: string;
  msisdnMasked: string;
  sandboxPhoneNumber: string | null;
  hasStkApplet: boolean;
}

interface SandboxResult {
  endpoint: string;
  correlationId: string;
  environment: string;
  requestPayload: Record<string, unknown>;
  responsePayload: Record<string, unknown>;
  advisory: { riskScore: number; decision: string; latencyMs: number };
}

const ENDPOINTS = [
  { value: "/number-verification/v2/verify", label: "Number Verification v2 (Silent Auth)" },
  { value: "/sim-swap/v2/check", label: "SIM Swap v2 Check" },
  { value: "/sim-swap/v2/retrieve-date", label: "SIM Swap v2 Retrieve Date" },
  { value: "/number-recycling/v1/check", label: "Number Recycling v1 Check" },
  { value: "/kyc-tenure/v1/check", label: "KYC Tenure v1 Check" },
] as const;

export function ApiPlayground() {
  const [profiles, setProfiles] = useState<SubscriberProfile[]>([]);
  const [endpoint, setEndpoint] = useState<string>(ENDPOINTS[0].value);
  const [phoneNumber, setPhoneNumber] = useState("+263771234101");
  const [useHashedInput, setUseHashedInput] = useState(false);
  const [maxAge, setMaxAge] = useState(48);
  const [referenceDate, setReferenceDate] = useState("2026-09-01");
  const [tenureDate, setTenureDate] = useState("2026-01-01");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SandboxResult | null>(null);

  useEffect(() => {
    fetch("/api/portal/subscribers")
      .then((res) => res.json())
      .then((json) => {
        if (Array.isArray(json.subscribers)) setProfiles(json.subscribers);
      })
      .catch(() => {});
  }, []);

  async function runCheck(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/portal/sandbox/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint,
          phoneNumber,
          useHashedInput,
          maxAge: Number(maxAge),
          referenceDate,
          tenureDate,
        }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        setError(json?.message ?? "Request failed.");
        setResult(null);
        return;
      }
      setResult(json);
    } catch {
      setError("Network error while executing sandbox call.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <form onSubmit={runCheck} className="geist-card p-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="endpoint" className="block text-sm font-medium">
              CAMARA Endpoint
            </label>
            <select
              id="endpoint"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              className="geist-input"
            >
              {ENDPOINTS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="phoneNumber" className="block text-sm font-medium">
              Phone Number (E.164)
            </label>
            <input
              id="phoneNumber"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="geist-input font-mono"
              placeholder="+263771234101"
            />
          </div>

          {endpoint === "/number-verification/v2/verify" && (
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={useHashedInput}
                onChange={(e) => setUseHashedInput(e.target.checked)}
                className="h-4 w-4"
              />
              <span>Send SHA-256 hashedPhoneNumber instead of raw MSISDN</span>
            </label>
          )}

          {endpoint === "/sim-swap/v2/check" && (
            <div className="space-y-1.5">
              <label htmlFor="maxAge" className="block text-sm font-medium">
                Max Age Window (Hours, 1–2400)
              </label>
              <input
                id="maxAge"
                type="number"
                min={1}
                max={2400}
                value={maxAge}
                onChange={(e) => setMaxAge(Number(e.target.value))}
                className="geist-input font-mono"
              />
            </div>
          )}

          {endpoint === "/number-recycling/v1/check" && (
            <div className="space-y-1.5">
              <label htmlFor="referenceDate" className="block text-sm font-medium">
                Reference Date
              </label>
              <input
                id="referenceDate"
                type="date"
                value={referenceDate}
                onChange={(e) => setReferenceDate(e.target.value)}
                className="geist-input font-mono"
              />
            </div>
          )}

          {endpoint === "/kyc-tenure/v1/check" && (
            <div className="space-y-1.5">
              <label htmlFor="tenureDate" className="block text-sm font-medium">
                Tenure Threshold Date
              </label>
              <input
                id="tenureDate"
                type="date"
                value={tenureDate}
                onChange={(e) => setTenureDate(e.target.value)}
                className="geist-input font-mono"
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border p-3 text-xs"
              style={{
                background: "var(--color-danger-bg)",
                borderColor: "var(--color-danger-border)",
                color: "var(--color-danger-fg)",
              }}
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="geist-btn-primary w-full inline-flex items-center justify-center gap-2 text-sm">
            <Play className="h-4 w-4" />
            {loading ? "Executing..." : "Run Check"}
          </button>
        </form>

        <div className="geist-card p-5 space-y-3">
          <h2 className="text-sm font-semibold">Seeded Sandbox Test Profiles</h2>
          <div className="space-y-2">
            {profiles.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => p.sandboxPhoneNumber && setPhoneNumber(p.sandboxPhoneNumber)}
                className="w-full text-left rounded-md border p-3 transition-colors"
                style={{
                  borderColor: phoneNumber === p.sandboxPhoneNumber ? "var(--color-accent)" : "var(--color-border)",
                  background: "var(--color-bg)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{p.label}</span>
                  <span className="font-mono text-xs" style={{ color: "var(--color-text-tertiary)" }}>
                    {p.sandboxPhoneNumber ?? p.msisdnMasked}
                  </span>
                </div>
                <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  {p.scenarioNote}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {!result ? (
          <div className="geist-card p-10 text-center space-y-2">
            <Play className="h-6 w-6 mx-auto" style={{ color: "var(--color-text-tertiary)" }} />
            <h2 className="text-sm font-semibold">Ready To Execute</h2>
            <p className="text-xs max-w-sm mx-auto" style={{ color: "var(--color-text-secondary)" }}>
              Select an endpoint and test subscriber, then run a check. Every call meters 1 unit, writes a masked audit entry, and queues a fraud-engine outbox signal.
            </p>
          </div>
        ) : (
          <div className="geist-card overflow-hidden">
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
              style={{ background: "var(--color-surface-subtle)", borderColor: "var(--color-border)" }}
            >
              <div className="flex items-center gap-2 text-xs">
                <CheckCircle2 className="h-4 w-4" style={{ color: "var(--color-success-fg)" }} />
                <span className="font-mono font-medium">200 OK · {result.endpoint}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  Risk {result.advisory.riskScore}/100 · {result.advisory.latencyMs}ms
                </span>
                <StatusBadge value={result.advisory.decision} />
              </div>
            </div>

            <div className="p-4 space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-medium" style={{ color: "var(--color-text-tertiary)" }}>
                  Request Body Sent
                </div>
                <pre
                  className="rounded-md p-3 text-xs font-mono overflow-x-auto border"
                  style={{ background: "var(--color-bg)", borderColor: "var(--color-border)" }}
                >
                  {JSON.stringify(result.requestPayload, null, 2)}
                </pre>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-medium" style={{ color: "var(--color-text-tertiary)" }}>
                  CAMARA Response Body
                </div>
                <pre
                  className="rounded-md p-3 text-xs font-mono overflow-x-auto border"
                  style={{ background: "var(--color-bg)", borderColor: "var(--color-border)" }}
                >
                  {JSON.stringify(result.responsePayload, null, 2)}
                </pre>
              </div>
              <div className="text-xs font-mono" style={{ color: "var(--color-text-tertiary)" }}>
                x-correlator: {result.correlationId} · Audited &amp; Queued To Outbox
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
