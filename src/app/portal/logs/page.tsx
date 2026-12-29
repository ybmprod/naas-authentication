"use client";

import { useEffect, useState } from "react";
import { Activity, AlertCircle } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface AuditRow {
  id: string;
  correlationId: string;
  actorType: string;
  actorId: string;
  action: string;
  endpoint: string;
  msisdnMasked: string | null;
  outcome: string;
  statusCode: number;
  riskScore: number | null;
  decision: string | null;
  latencyMs: number;
  createdAt: string;
}

export default function LogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [decision, setDecision] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function handleDecisionChange(next: string) {
    setDecision(next);
    setLoading(true);
    setError(null);
  }

  useEffect(() => {
    let active = true;
    const query = decision === "all" ? "" : `?decision=${encodeURIComponent(decision)}`;
    fetch(`/api/portal/logs${query}`)
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.message ?? "Failed to fetch logs.");
        if (active) setLogs(json.logs ?? []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Network error.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [decision]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">Audit Logs</h1>
          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            Append-only call trail scoped to your partner workspace. Raw MSISDNs and secrets are never persisted.
          </p>
        </div>
        <select
          aria-label="Filter By Decision"
          value={decision}
          onChange={(e) => handleDecisionChange(e.target.value)}
          className="geist-input sm:w-44"
        >
          <option value="all">All Decisions</option>
          <option value="Allow">Allow</option>
          <option value="StepUp">StepUp</option>
          <option value="Deny">Deny</option>
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border p-3 text-sm"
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

      <div className="geist-card overflow-hidden">
        {loading ? (
          <div className="p-6 h-48 animate-pulse" />
        ) : logs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Activity className="h-6 w-6 mx-auto" style={{ color: "var(--color-text-tertiary)" }} />
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
              No audit records match the current filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr
                  className="border-b"
                  style={{ background: "var(--color-surface-subtle)", borderColor: "var(--color-border)", color: "var(--color-text-tertiary)" }}
                >
                  <th className="px-4 py-3 font-medium">Timestamp</th>
                  <th className="px-4 py-3 font-medium">Endpoint</th>
                  <th className="px-4 py-3 font-medium">Subscriber</th>
                  <th className="px-4 py-3 font-medium">Decision</th>
                  <th className="px-4 py-3 font-medium text-right">Risk</th>
                  <th className="px-4 py-3 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((row) => (
                  <tr key={row.id} className="border-b last:border-b-0" style={{ borderColor: "var(--color-border)" }}>
                    <td className="px-4 py-3 font-mono whitespace-nowrap" style={{ color: "var(--color-text-secondary)" }}>
                      {new Date(row.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">{row.endpoint}</td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap" style={{ color: "var(--color-text-secondary)" }}>
                      {row.msisdnMasked ?? "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.decision ? <StatusBadge value={row.decision} /> : <StatusBadge value={row.outcome} />}
                    </td>
                    <td className="px-4 py-3 text-right font-mono whitespace-nowrap">
                      {row.riskScore !== null ? `${row.riskScore}/100` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono whitespace-nowrap">{row.statusCode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
