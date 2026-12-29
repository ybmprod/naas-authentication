"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, AlertCircle, ArrowRight, KeyRound, Play, RefreshCw } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface OverviewData {
  partner: { name: string; sector: string; status: string; rateLimitPm: number } | null;
  metrics: { activeClients: number; totalCalls: number; deniedCalls: number; environment: string };
  usageByEndpoint: Array<{ endpoint: string; units: number }>;
  recentLogs: Array<{
    id: string;
    endpoint: string;
    msisdnMasked: string | null;
    outcome: string;
    statusCode: number;
    riskScore: number | null;
    decision: string | null;
    latencyMs: number;
    createdAt: string;
  }>;
}

export default function PortalOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchOverview() {
    const res = await fetch("/api/portal/overview");
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(json?.message ?? "Failed to load overview metrics.");
    }
    return json as OverviewData;
  }

  function load() {
    setLoading(true);
    setError(null);
    fetchOverview()
      .then((json) => setData(json))
      .catch((err) => setError(err instanceof Error ? err.message : "Network error while loading workspace metrics."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let active = true;
    fetchOverview()
      .then((json) => {
        if (active) setData(json);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Network error while loading workspace metrics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-56 rounded" style={{ background: "var(--color-surface-subtle)" }} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="geist-card h-24" />
          ))}
        </div>
        <div className="geist-card h-64" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="geist-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm" style={{ color: "var(--color-danger-fg)" }}>
          <AlertCircle className="h-4 w-4" />
          <span>{error ?? "Unable to load overview."}</span>
        </div>
        <button type="button" onClick={load} className="geist-btn-secondary inline-flex items-center gap-2 px-4 text-sm">
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">Overview</h1>
            <StatusBadge value={data.metrics.environment === "live" ? "Active" : "Sandbox"} />
          </div>
          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            {data.partner?.name ?? "Partner Workspace"} · {data.partner?.sector} · Rate limit{" "}
            <span className="font-mono">{data.partner?.rateLimitPm ?? 120}/min</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/portal/credentials" className="geist-btn-secondary inline-flex items-center gap-2 px-4 text-sm">
            <KeyRound className="h-4 w-4" />
            Manage Keys
          </Link>
          <Link href="/portal/sandbox" className="geist-btn-primary inline-flex items-center gap-2 px-4 text-sm">
            <Play className="h-4 w-4" />
            Open Sandbox
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="geist-card p-5 space-y-1">
          <div className="text-xs font-medium" style={{ color: "var(--color-text-tertiary)" }}>Metered API Calls</div>
          <div className="text-2xl font-semibold tracking-tight font-mono">{data.metrics.totalCalls}</div>
        </div>
        <div className="geist-card p-5 space-y-1">
          <div className="text-xs font-medium" style={{ color: "var(--color-text-tertiary)" }}>Active API Clients</div>
          <div className="text-2xl font-semibold tracking-tight font-mono">{data.metrics.activeClients}</div>
        </div>
        <div className="geist-card p-5 space-y-1">
          <div className="text-xs font-medium" style={{ color: "var(--color-text-tertiary)" }}>High-Risk Denies</div>
          <div className="text-2xl font-semibold tracking-tight font-mono">{data.metrics.deniedCalls}</div>
        </div>
        <div className="geist-card p-5 space-y-1">
          <div className="text-xs font-medium" style={{ color: "var(--color-text-tertiary)" }}>Workspace Status</div>
          <div className="pt-1">
            <StatusBadge value={data.partner?.status ?? "ACTIVE"} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 geist-card p-5 space-y-4">
          <h2 className="text-base font-semibold">Metered Usage By Endpoint</h2>
          {data.usageByEndpoint.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <Activity className="h-6 w-6 mx-auto" style={{ color: "var(--color-text-tertiary)" }} />
              <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                No metered calls recorded yet.
              </p>
              <Link href="/portal/sandbox" className="text-sm font-medium inline-flex items-center gap-1" style={{ color: "var(--color-accent)" }}>
                Run Your First Check <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {data.usageByEndpoint.map((row) => (
                <div
                  key={row.endpoint}
                  className="flex items-center justify-between gap-3 border-b pb-2.5 last:border-b-0 last:pb-0"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <span className="font-mono text-xs truncate">{row.endpoint}</span>
                  <span className="font-mono text-xs font-semibold shrink-0">{row.units} units</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 geist-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent Audited Calls</h2>
            <Link href="/portal/logs" className="text-xs font-medium" style={{ color: "var(--color-accent)" }}>
              View All →
            </Link>
          </div>
          {data.recentLogs.length === 0 ? (
            <div className="py-8 text-center text-sm" style={{ color: "var(--color-text-secondary)" }}>
              Audit entries appear automatically once you call a CAMARA endpoint.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--color-border)", color: "var(--color-text-tertiary)" }}>
                    <th className="py-2 pr-3 font-medium">Endpoint</th>
                    <th className="py-2 pr-3 font-medium">Subscriber</th>
                    <th className="py-2 pr-3 font-medium">Decision</th>
                    <th className="py-2 font-medium text-right">Latency</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentLogs.map((log) => (
                    <tr key={log.id} className="border-b last:border-b-0" style={{ borderColor: "var(--color-border)" }}>
                      <td className="py-2.5 pr-3 font-mono whitespace-nowrap">{log.endpoint}</td>
                      <td className="py-2.5 pr-3 font-mono whitespace-nowrap" style={{ color: "var(--color-text-secondary)" }}>
                        {log.msisdnMasked ?? "—"}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        {log.decision ? <StatusBadge value={log.decision} /> : <StatusBadge value={log.outcome} />}
                      </td>
                      <td className="py-2.5 text-right font-mono whitespace-nowrap" style={{ color: "var(--color-text-secondary)" }}>
                        {log.latencyMs}ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
