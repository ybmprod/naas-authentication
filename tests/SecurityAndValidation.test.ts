import { describe, expect, it } from "vitest";
import { hasRequiredScope, intersectScopes } from "@/domain/PartnerScopes";
import { checkRateLimit, resetRateLimitsForTest } from "@/services/RateLimiter";
import { registerSchema, simSwapCheckSchema } from "@/lib/Validation";

describe("Scopes, Rate Limiter, and Validation", () => {
  it("intersects assigned scopes strictly and rejects unknown scopes", () => {
    const assigned = ["number-verification:verify:read", "sim-swap:check"];
    expect(intersectScopes(assigned, "openid sim-swap:check admin:all")).toEqual(["sim-swap:check"]);
    expect(hasRequiredScope(["sim-swap:check"], "kyc-tenure:check")).toBe(false);
  });

  it("enforces sliding-window rate limits", () => {
    resetRateLimitsForTest();
    expect(checkRateLimit("p1", 2, 1000, 100).allowed).toBe(true);
    expect(checkRateLimit("p1", 2, 1000, 200).allowed).toBe(true);
    expect(checkRateLimit("p1", 2, 1000, 300).allowed).toBe(false);
    expect(checkRateLimit("p1", 2, 1000, 1300).allowed).toBe(true);
  });

  it("rejects missing legal acceptance and out-of-range maxAge", () => {
    const badReg = registerSchema.safeParse({
      fullName: "Test User",
      organizationName: "Bank",
      email: "user@bank.co.zw",
      password: "Password123",
      termsAccepted: false,
    });
    expect(badReg.success).toBe(false);

    const badSwap = simSwapCheckSchema.safeParse({
      phoneNumber: "+263771234101",
      maxAge: 9999,
    });
    expect(badSwap.success).toBe(false);
  });
});
