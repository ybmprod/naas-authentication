type Tone = "success" | "warning" | "danger" | "info" | "neutral";

const TONE_MAP: Record<string, Tone> = {
  Allow: "success",
  Active: "success",
  ACTIVE: "success",
  Verified: "success",
  DELIVERED: "success",
  Configured: "info",
  Planned: "info",
  StepUp: "warning",
  Sandbox: "warning",
  QUEUED: "warning",
  Deny: "danger",
  Swapped: "danger",
  Recycled: "danger",
  SUSPENDED: "danger",
  REVOKED: "danger",
  FAILED: "danger",
  Forbidden: "danger",
  Disabled: "neutral",
};

const STYLES: Record<Tone, { color: string; background: string; borderColor: string }> = {
  success: {
    color: "var(--color-success-fg)",
    background: "var(--color-success-bg)",
    borderColor: "var(--color-success-border)",
  },
  warning: {
    color: "var(--color-warning-fg)",
    background: "var(--color-warning-bg)",
    borderColor: "var(--color-warning-border)",
  },
  danger: {
    color: "var(--color-danger-fg)",
    background: "var(--color-danger-bg)",
    borderColor: "var(--color-danger-border)",
  },
  info: {
    color: "var(--color-info-fg)",
    background: "var(--color-info-bg)",
    borderColor: "var(--color-info-border)",
  },
  neutral: {
    color: "var(--color-text-secondary)",
    background: "var(--color-surface-subtle)",
    borderColor: "var(--color-border)",
  },
};

function formatLabel(status: string): string {
  if (status === "ACTIVE") return "Active";
  if (status === "SUSPENDED") return "Suspended";
  if (status === "REVOKED") return "Revoked";
  if (status === "QUEUED") return "Queued";
  if (status === "DELIVERED") return "Delivered";
  if (status === "FAILED") return "Failed";
  return status;
}

export function StatusBadge({ value, toneOverride }: { value: string; toneOverride?: Tone }) {
  const tone = toneOverride ?? TONE_MAP[value] ?? "neutral";
  return (
    <span
      className="inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap"
      style={STYLES[tone]}
    >
      {formatLabel(value)}
    </span>
  );
}
