export interface ScopeDefinition {
  id: string;
  label: string;
  endpoint: string;
  description: string;
  phase: "Core" | "Extended";
}

export const CAMARA_SCOPES: readonly ScopeDefinition[] = [
  {
    id: "number-verification:verify:read",
    label: "Number Verification",
    endpoint: "/number-verification/v2/verify",
    description: "Verify whether the active network session matches the supplied MSISDN or SHA-256 hash.",
    phase: "Core",
  },
  {
    id: "sim-swap:check",
    label: "SIM Swap Check",
    endpoint: "/sim-swap/v2/check",
    description: "Check if a SIM swap occurred within a configurable maxAge hour window.",
    phase: "Core",
  },
  {
    id: "sim-swap:retrieve-date",
    label: "SIM Swap Retrieve Date",
    endpoint: "/sim-swap/v2/retrieve-date",
    description: "Return the ISO-8601 timestamp of the latest SIM change for a subscriber.",
    phase: "Core",
  },
  {
    id: "number-recycling:check",
    label: "Number Recycling",
    endpoint: "/number-recycling/v1/check",
    description: "Check whether the subscriber behind an MSISDN changed since a reference date.",
    phase: "Extended",
  },
  {
    id: "kyc-tenure:check",
    label: "KYC Tenure",
    endpoint: "/kyc-tenure/v1/check",
    description: "Verify subscriber tenure and contract continuity against a threshold date.",
    phase: "Extended",
  },
] as const;

const KNOWN_SCOPE_SET = new Set(CAMARA_SCOPES.map((s) => s.id));

export function isKnownScope(scope: string): boolean {
  return KNOWN_SCOPE_SET.has(scope);
}

export function intersectScopes(assigned: string[], requestedRaw?: string): string[] {
  const validAssigned = assigned.filter((scope) => isKnownScope(scope));
  if (!requestedRaw || requestedRaw.trim() === "") {
    return validAssigned;
  }
  const requested = requestedRaw
    .trim()
    .split(/\s+/)
    .filter((token) => token !== "openid");

  return validAssigned.filter((scope) => requested.includes(scope));
}

export function hasRequiredScope(grantedScopes: string[], requiredScope: string): boolean {
  return grantedScopes.includes(requiredScope);
}

export function parseStoredScopes(scopesJson: string): string[] {
  try {
    const parsed: unknown = JSON.parse(scopesJson);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && isKnownScope(item));
  } catch {
    return [];
  }
}
