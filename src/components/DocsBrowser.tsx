"use client";

import { useState } from "react";
import { StatusBadge } from "./StatusBadge";

interface EndpointSpec {
  id: string;
  method: string;
  path: string;
  title: string;
  scope: string;
  description: string;
  requestJson: string;
  responseJson: string;
  curl: string;
}

const SPECS: EndpointSpec[] = [
  {
    id: "token",
    method: "POST",
    path: "/oauth/token",
    title: "Issue Scoped Access Token",
    scope: "client_credentials / ciba",
    description: "Exchanges partner credentials (or a CIBA auth_req_id) for a short-lived 15-minute scoped Bearer JWT.",
    requestJson: `{
  "grant_type": "client_credentials",
  "client_id": "zdb_sandbox_client_01",
  "client_secret": "<your-secret>",
  "scope": "number-verification:verify:read sim-swap:check"
}`,
    responseJson: `{
  "access_token": "eyJhbGciOiJIUzI1NiJ9...",
  "token_type": "Bearer",
  "expires_in": 900,
  "scope": "number-verification:verify:read sim-swap:check"
}`,
    curl: `curl -X POST http://localhost:3000/oauth/token \\
  -H "Content-Type: application/json" \\
  -d '{"grant_type":"client_credentials","client_id":"zdb_sandbox_client_01","client_secret":"<secret>","scope":"sim-swap:check"}'`,
  },
  {
    id: "nv",
    method: "POST",
    path: "/number-verification/v2/verify",
    title: "Silent Number Verification",
    scope: "number-verification:verify:read",
    description: "Verifies whether the active network session matches a supplied E.164 phoneNumber or SHA-256 hashedPhoneNumber.",
    requestJson: `{
  "phoneNumber": "+263771234101"
}`,
    responseJson: `{
  "devicePhoneNumberVerified": true
}`,
    curl: `curl -X POST http://localhost:3000/number-verification/v2/verify \\
  -H "Authorization: Bearer <access_token>" \\
  -H "Content-Type: application/json" \\
  -d '{"phoneNumber":"+263771234101"}'`,
  },
  {
    id: "swap-check",
    method: "POST",
    path: "/sim-swap/v2/check",
    title: "SIM Swap Check",
    scope: "sim-swap:check",
    description: "Checks if the subscriber's SIM card was replaced within maxAge hours (1–2400, default 240).",
    requestJson: `{
  "phoneNumber": "+263771234102",
  "maxAge": 48
}`,
    responseJson: `{
  "swapped": true
}`,
    curl: `curl -X POST http://localhost:3000/sim-swap/v2/check \\
  -H "Authorization: Bearer <access_token>" \\
  -H "Content-Type: application/json" \\
  -d '{"phoneNumber":"+263771234102","maxAge":48}'`,
  },
  {
    id: "swap-date",
    method: "POST",
    path: "/sim-swap/v2/retrieve-date",
    title: "Retrieve Latest SIM Swap Date",
    scope: "sim-swap:retrieve-date",
    description: "Returns the ISO-8601 timestamp of the latest SIM change or null when no swap history exists.",
    requestJson: `{
  "phoneNumber": "+263771234102"
}`,
    responseJson: `{
  "latestSimChange": "2026-12-28T20:00:00.000Z"
}`,
    curl: `curl -X POST http://localhost:3000/sim-swap/v2/retrieve-date \\
  -H "Authorization: Bearer <access_token>" \\
  -H "Content-Type: application/json" \\
  -d '{"phoneNumber":"+263771234102"}'`,
  },
  {
    id: "recycling",
    method: "POST",
    path: "/number-recycling/v1/check",
    title: "Number Recycling Check",
    scope: "number-recycling:check",
    description: "Checks whether the subscriber behind an MSISDN changed since referenceDate.",
    requestJson: `{
  "phoneNumber": "+263771234104",
  "referenceDate": "2026-09-01"
}`,
    responseJson: `{
  "phoneNumberRecycled": true,
  "riskScore": 82,
  "decision": "Deny"
}`,
    curl: `curl -X POST http://localhost:3000/number-recycling/v1/check \\
  -H "Authorization: Bearer <access_token>" \\
  -H "Content-Type: application/json" \\
  -d '{"phoneNumber":"+263771234104","referenceDate":"2026-09-01"}'`,
  },
  {
    id: "tenure",
    method: "POST",
    path: "/kyc-tenure/v1/check",
    title: "KYC Tenure Check",
    scope: "kyc-tenure:check",
    description: "Confirms subscriber activation tenure relative to tenureDate with advisory risk decision.",
    requestJson: `{
  "phoneNumber": "+263771234105",
  "tenureDate": "2026-01-01"
}`,
    responseJson: `{
  "tenureDateCheck": false,
  "tenureMonths": 0,
  "contractActive": true,
  "riskScore": 62,
  "decision": "StepUp"
}`,
    curl: `curl -X POST http://localhost:3000/kyc-tenure/v1/check \\
  -H "Authorization: Bearer <access_token>" \\
  -H "Content-Type: application/json" \\
  -d '{"phoneNumber":"+263771234105","tenureDate":"2026-01-01"}'`,
  },
];

export function DocsBrowser() {
  const [activeId, setActiveId] = useState(SPECS[0].id);
  const current = SPECS.find((s) => s.id === activeId) ?? SPECS[0];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-4 space-y-1.5">
        {SPECS.map((spec) => {
          const active = spec.id === activeId;
          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => setActiveId(spec.id)}
              className="w-full text-left rounded-md px-3 py-2.5 border transition-colors"
              style={{
                background: active ? "var(--color-surface-active)" : "var(--color-surface)",
                borderColor: active ? "var(--color-border-strong)" : "var(--color-border)",
              }}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold" style={{ color: "var(--color-accent)" }}>
                  {spec.method}
                </span>
                <span className="text-xs font-medium truncate">{spec.title}</span>
              </div>
              <div className="mt-0.5 font-mono text-[11px] truncate" style={{ color: "var(--color-text-tertiary)" }}>
                {spec.path}
              </div>
            </button>
          );
        })}
      </div>

      <div className="lg:col-span-8 geist-card p-6 space-y-5">
        <div className="space-y-2 border-b pb-4" style={{ borderColor: "var(--color-border)" }}>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge value="Active" />
            <code className="font-mono text-xs" style={{ color: "var(--color-text-secondary)" }}>
              Scope: {current.scope}
            </code>
          </div>
          <h2 className="text-xl font-semibold tracking-tight">{current.title}</h2>
          <p className="font-mono text-xs" style={{ color: "var(--color-accent)" }}>
            {current.method} {current.path}
          </p>
          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            {current.description}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <div className="text-xs font-medium" style={{ color: "var(--color-text-tertiary)" }}>Request Example</div>
            <pre
              className="rounded-md p-3 text-xs font-mono overflow-x-auto border"
              style={{ background: "var(--color-bg)", borderColor: "var(--color-border)" }}
            >
              {current.requestJson}
            </pre>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-medium" style={{ color: "var(--color-text-tertiary)" }}>Response Example (200)</div>
            <pre
              className="rounded-md p-3 text-xs font-mono overflow-x-auto border"
              style={{ background: "var(--color-bg)", borderColor: "var(--color-border)" }}
            >
              {current.responseJson}
            </pre>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-medium" style={{ color: "var(--color-text-tertiary)" }}>cURL Snippet</div>
          <pre
            className="rounded-md p-3 text-xs font-mono overflow-x-auto border"
            style={{ background: "var(--color-bg)", borderColor: "var(--color-border)" }}
          >
            {current.curl}
          </pre>
        </div>
      </div>
    </div>
  );
}
