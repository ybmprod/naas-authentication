"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface AdminOverview {
  posture: Array<{ name: string; category: string; status: string; note: string }>;
  totals: { partners: number; totalUsage: number; totalAudit: number; outboxByStatus: Record<string, number> };
  partners: Array<{
    id: string;
    name: string;
    sector: string;
    status: "ACTIVE" | "SUSPENDED";
    rateLimitPm: number;
    usersCount: number;
    clientsCount: number;
    callsCount: number;
  }>;
  recentOutbox: Array<{
    id: string;
    eventType: string;
    msisdnHash: string;
    riskScore: number;
    decision: string;
    status: string;
    lastError: string | null;
    createdAt: string;
  }>;
}

export default function AdminPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchAdminOverview() {
    const res = await fetch("/api/admin/overview");
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(json?.message ?? "Access denied.");
    }
    return json as AdminOverview;
  }

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchAdminOverview());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while loading admin console.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchAdminOverview()
      .then((json) => {
        if (active) setData(json);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Network error while loading admin console.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function togglePartnerStatus(partnerId: string, current: "ACTIVE" | "SUSPENDED") {
    const next = current === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    const res = await fetch("/api/admin/partners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partnerId, status: next }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      setError(json?.message ?? "Failed to update partner status.");
      return;
    }
    await load();
  }

  if (loading) {
    return <div className="geist-card h-64 animate-pulse" />;
  }

  if (error || !data) {
    return (
      <div className="geist-card p-6 flex items-center gap-2 text-sm" style={{ color: "var(--color-danger-fg)" }}>
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{error ?? "Admin access required."}</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5" />
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">Admin Console</h1>
        </div>
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Operator security posture, partner isolation controls, and AI fraud-engine outbox monitor.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="geist-card p-5 space-y-1">
          <div className="text-xs" style={{ color: "var(--color-text-tertiary)" }}>Partners</div>
          <div className="text-2xl font-semibold font-mono">{data.totals.partners}</div>
        </div>
        <div className="geist-card p-5 space-y-1">
          <div className="text-xs" style={{ color: "var(--color-text-tertiary)" }}>Global Metered Calls</div>
          <div className="text-2xl font-semibold font-mono">{data.totals.totalUsage}</div>
        </div>
        <div className="geist-card p-5 space-y-1">
          <div className="text-xs" style={{ color: "var(--color-text-tertiary)" }}>Audit Entries</div>
          <div className="text-2xl font-semibold font-mono">{data.totals.totalAudit}</div>
        </div>
        <div className="geist-card p-5 space-y-1">
          <div className="text-xs" style={{ color: "var(--color-text-tertiary)" }}>Queued Outbox Signals</div>
          <div className="text-2xl font-semibold font-mono">{data.totals.outboxByStatus.QUEUED ?? 0}</div>
        </div>
      </div>

      <section className="geist-card p-5 space-y-4">
        <h2 className="text-base font-semibold">Security Posture (Honest Local Status)</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {data.posture.map((item) => (
            <div key={item.name} className="rounded-md border p-3.5 space-y-1.5" style={{ borderColor: "var(--color-border)", background: "var(--color-bg)" }}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold">{item.name}</span>
                <StatusBadge value={item.status} />
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                {item.note}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="geist-card overflow-hidden">
        <div className="border-b px-5 py-4" style={{ borderColor: "var(--color-border)" }}>
          <h2 className="text-base font-semibold">Partner Organizations</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b" style={{ background: "var(--color-surface-subtle)", borderColor: "var(--color-border)", color: "var(--color-text-tertiary)" }}>
                <th className="px-4 py-3 font-medium">Partner</th>
                <th className="px-4 py-3 font-medium">Sector</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Clients</th>
                <th className="px-4 py-3 font-medium text-right">Calls</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {data.partners.map((p) => (
                <tr key={p.id} className="border-b last:border-b-0" style={{ borderColor: "var(--color-border)" }}>
                  <td className="px-4 py-3 font-medium whitespace-nowrap">{p.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: "var(--color-text-secondary)" }}>{p.sector}</td>
                  <td className="px-4 py-3 whitespace-nowrap"><StatusBadge value={p.status} /></td>
                  <td className="px-4 py-3 text-right font-mono">{p.clientsCount}</td>
                  <td className="px-4 py-3 text-right font-mono">{p.callsCount}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => togglePartnerStatus(p.id, p.status)}
                      className="text-xs font-medium underline"
                      style={{ color: p.status === "ACTIVE" ? "var(--color-danger-fg)" : "var(--color-success-fg)" }}
                    >
                      {p.status === "ACTIVE" ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="geist-card overflow-hidden">
        <div className="border-b px-5 py-4" style={{ borderColor: "var(--color-border)" }}>
          <h2 className="text-base font-semibold">AI Fraud-Signal Outbox</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b" style={{ background: "var(--color-surface-subtle)", borderColor: "var(--color-border)", color: "var(--color-text-tertiary)" }}>
                <th className="px-4 py-3 font-medium">Event Type</th>
                <th className="px-4 py-3 font-medium">Subscriber Hash</th>
                <th className="px-4 py-3 font-medium">Decision</th>
                <th className="px-4 py-3 font-medium text-right">Risk</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOutbox.map((ev) => (
                <tr key={ev.id} className="border-b last:border-b-0" style={{ borderColor: "var(--color-border)" }}>
                  <td className="px-4 py-3 font-mono whitespace-nowrap">{ev.eventType}</td>
                  <td className="px-4 py-3 font-mono whitespace-nowrap" style={{ color: "var(--color-text-secondary)" }}>{ev.msisdnHash}</td>
                  <td className="px-4 py-3 whitespace-nowrap"><StatusBadge value={ev.decision} /></td>
                  <td className="px-4 py-3 text-right font-mono">{ev.riskScore}/100</td>
                  <td className="px-4 py-3 whitespace-nowrap"><StatusBadge value={ev.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
