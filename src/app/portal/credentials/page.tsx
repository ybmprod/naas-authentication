"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check, Copy, KeyRound, Plus, RefreshCw, ShieldAlert } from "lucide-react";
import { CAMARA_SCOPES } from "@/domain/PartnerScopes";
import { StatusBadge } from "@/components/StatusBadge";

interface ApiClientRow {
  id: string;
  clientId: string;
  name: string;
  scopes: string[];
  status: "ACTIVE" | "REVOKED";
  lastUsedAt: string | null;
  createdAt: string;
}

export default function CredentialsPage() {
  const [clients, setClients] = useState<ApiClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    "number-verification:verify:read",
    "sim-swap:check",
  ]);
  const [creating, setCreating] = useState(false);
  const [revealedSecret, setRevealedSecret] = useState<{ clientId: string; secret: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  async function fetchClients() {
    const res = await fetch("/api/portal/credentials");
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(json?.message ?? "Failed to load API clients.");
    }
    return (json.clients ?? []) as ApiClientRow[];
  }

  async function loadClients() {
    setLoading(true);
    setError(null);
    try {
      setClients(await fetchClients());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while loading credentials.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchClients()
      .then((rows) => {
        if (active) setClients(rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Network error while loading credentials.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function toggleScope(scopeId: string) {
    setSelectedScopes((prev) =>
      prev.includes(scopeId) ? prev.filter((s) => s !== scopeId) : [...prev, scopeId],
    );
  }

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/portal/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, scopes: selectedScopes }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.message ?? "Failed to create client.");
        return;
      }
      setRevealedSecret({ clientId: json.client.clientId, secret: json.client.clientSecretOnce });
      setName("");
      await loadClients();
    } catch {
      setError("Network error while creating client.");
    } finally {
      setCreating(false);
    }
  }

  async function handleRotate(id: string) {
    setError(null);
    const res = await fetch(`/api/portal/credentials/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rotateSecret: true }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setError(json?.message ?? "Failed to rotate secret.");
      return;
    }
    setRevealedSecret({ clientId: json.client.clientId, secret: json.client.clientSecretOnce });
    await loadClients();
  }

  async function handleRevoke(id: string) {
    setError(null);
    const res = await fetch(`/api/portal/credentials/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "REVOKED" }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      setError(json?.message ?? "Failed to revoke client.");
      return;
    }
    setConfirmRevokeId(null);
    await loadClients();
  }

  async function copySecret() {
    if (!revealedSecret) return;
    await navigator.clipboard.writeText(revealedSecret.secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">API Credentials</h1>
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Provision least-privilege OAuth 2.0 clients. Secrets are bcrypt-hashed and shown exactly once.
        </p>
      </div>

      {revealedSecret && (
        <div
          role="status"
          className="geist-card p-5 space-y-3 border"
          style={{ borderColor: "var(--color-warning-border)", background: "var(--color-warning-bg)" }}
        >
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--color-warning-fg)" }}>
            <ShieldAlert className="h-4 w-4" />
            Copy This Client Secret Now — It Will Not Be Shown Again
          </div>
          <div className="grid gap-2 text-xs font-mono">
            <div>Client ID: <strong>{revealedSecret.clientId}</strong></div>
            <div className="flex flex-wrap items-center gap-2">
              <code
                className="rounded px-2.5 py-1.5 border break-all"
                style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
              >
                {revealedSecret.secret}
              </code>
              <button
                type="button"
                onClick={copySecret}
                className="geist-btn-secondary inline-flex min-h-[34px] items-center gap-1.5 px-3 text-xs"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Secret"}
              </button>
              <button
                type="button"
                onClick={() => setRevealedSecret(null)}
                className="text-xs underline px-2"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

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

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreate} className="lg:col-span-5 geist-card p-5 space-y-4 h-fit">
          <h2 className="text-base font-semibold">Create Client</h2>
          <div className="space-y-1.5">
            <label htmlFor="clientName" className="block text-sm font-medium">
              Application Name
            </label>
            <input
              id="clientName"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={creating}
              className="geist-input"
              placeholder="e.g. Mobile App Backend"
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Assigned CAMARA Scopes</legend>
            {CAMARA_SCOPES.map((scope) => (
              <label
                key={scope.id}
                className="flex items-start gap-2.5 rounded-md border p-2.5 text-xs cursor-pointer"
                style={{ borderColor: "var(--color-border)", background: "var(--color-bg)" }}
              >
                <input
                  type="checkbox"
                  checked={selectedScopes.includes(scope.id)}
                  onChange={() => toggleScope(scope.id)}
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                <span>
                  <strong className="block font-medium">{scope.label}</strong>
                  <span className="font-mono" style={{ color: "var(--color-text-tertiary)" }}>{scope.id}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <button type="submit" disabled={creating || selectedScopes.length === 0} className="geist-btn-primary w-full inline-flex items-center justify-center gap-2 text-sm">
            <Plus className="h-4 w-4" />
            {creating ? "Creating..." : "Create Client"}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            <div className="geist-card h-44 animate-pulse" />
          ) : clients.length === 0 ? (
            <div className="geist-card p-8 text-center space-y-2">
              <KeyRound className="h-6 w-6 mx-auto" style={{ color: "var(--color-text-tertiary)" }} />
              <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                No API clients provisioned yet. Create one to request OAuth 2.0 tokens.
              </p>
            </div>
          ) : (
            clients.map((client) => (
              <div key={client.id} className="geist-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">{client.name}</h3>
                    <p className="font-mono text-xs" style={{ color: "var(--color-text-tertiary)" }}>
                      {client.clientId}
                    </p>
                  </div>
                  <StatusBadge value={client.status} />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {client.scopes.map((s) => (
                    <span
                      key={s}
                      className="rounded px-2 py-0.5 font-mono text-[11px] border"
                      style={{ background: "var(--color-surface-subtle)", borderColor: "var(--color-border)", color: "var(--color-text-secondary)" }}
                    >
                      {s}
                    </span>
                  ))}
                </div>

                {client.status === "ACTIVE" && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleRotate(client.id)}
                      className="geist-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 px-3 text-xs"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Rotate Secret
                    </button>
                    {confirmRevokeId === client.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRevoke(client.id)}
                          className="min-h-[36px] rounded-md px-3 text-xs font-medium border"
                          style={{
                            background: "var(--color-danger-bg)",
                            borderColor: "var(--color-danger-border)",
                            color: "var(--color-danger-fg)",
                          }}
                        >
                          Confirm Revoke
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRevokeId(null)}
                          className="text-xs underline px-1"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRevokeId(client.id)}
                        className="min-h-[36px] rounded-md px-3 text-xs font-medium"
                        style={{ color: "var(--color-danger-fg)" }}
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
