import { createHash } from "node:crypto";

const E164_PATTERN = /^\+[1-9]\d{7,14}$/;
const SHA256_HEX_PATTERN = /^[a-f0-9]{64}$/;

export function normalizePhoneNumber(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("tel:")) {
    const stripped = cleaned.slice(4);
    return E164_PATTERN.test(stripped) ? stripped : null;
  }
  return E164_PATTERN.test(cleaned) ? cleaned : null;
}

export function isSha256Hex(raw: string): boolean {
  return SHA256_HEX_PATTERN.test(raw.trim().toLowerCase());
}

export function hashMsisdn(normalizedE164: string): string {
  return createHash("sha256").update(normalizedE164.trim()).digest("hex");
}

export function maskMsisdn(normalizedE164: string): string {
  const value = normalizedE164.trim();
  if (value.length < 7) return "***";
  return `${value.slice(0, 6)}****${value.slice(-3)}`;
}

export function maskHash(hash: string): string {
  const value = hash.trim().toLowerCase();
  if (value.length < 12) return "sha256:***";
  return `sha256:${value.slice(0, 6)}…${value.slice(-4)}`;
}

export interface ResolvedMsisdn {
  msisdnHash: string;
  msisdnMasked: string;
}

export function resolveMsisdnIdentifier(input: {
  phoneNumber?: string;
  hashedPhoneNumber?: string;
}): ResolvedMsisdn | null {
  if (input.phoneNumber) {
    const normalized = normalizePhoneNumber(input.phoneNumber);
    if (!normalized) return null;
    return {
      msisdnHash: hashMsisdn(normalized),
      msisdnMasked: maskMsisdn(normalized),
    };
  }
  if (input.hashedPhoneNumber) {
    const lower = input.hashedPhoneNumber.trim().toLowerCase();
    if (!isSha256Hex(lower)) return null;
    return {
      msisdnHash: lower,
      msisdnMasked: maskHash(lower),
    };
  }
  return null;
}
