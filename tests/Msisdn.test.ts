import { describe, expect, it } from "vitest";
import { hashMsisdn, maskMsisdn, normalizePhoneNumber, resolveMsisdnIdentifier } from "@/domain/Msisdn";

describe("Msisdn Domain Rules", () => {
  it("normalizes valid E.164 and tel: URIs and rejects invalid input", () => {
    expect(normalizePhoneNumber("+263 77 123-4101")).toBe("+263771234101");
    expect(normalizePhoneNumber("tel:+263771234101")).toBe("+263771234101");
    expect(normalizePhoneNumber("0771234101")).toBeNull();
    expect(normalizePhoneNumber("abc")).toBeNull();
  });

  it("hashes consistently and masks raw numbers", () => {
    const hash = hashMsisdn("+263771234101");
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(maskMsisdn("+263771234101")).toBe("+26377****101");
  });

  it("resolves both plain phoneNumber and SHA-256 hashedPhoneNumber", () => {
    const expectedHash = hashMsisdn("+263771234101");
    expect(resolveMsisdnIdentifier({ phoneNumber: "+263771234101" })?.msisdnHash).toBe(expectedHash);
    expect(resolveMsisdnIdentifier({ hashedPhoneNumber: expectedHash })?.msisdnHash).toBe(expectedHash);
    expect(resolveMsisdnIdentifier({ hashedPhoneNumber: "not-a-hash" })).toBeNull();
  });
});
