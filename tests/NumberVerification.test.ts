import { describe, expect, it } from "vitest";
import { evaluateNumberVerification } from "@/domain/NumberVerification";
import { hashMsisdn } from "@/domain/Msisdn";
import type { SubscriberRecord } from "@/domain/Types";

const baseSubscriber: SubscriberRecord = {
  id: "sub-1",
  label: "Test",
  scenarioNote: "Test",
  msisdnHash: hashMsisdn("+263771234101"),
  msisdnMasked: "+26377****101",
  networkSessionMatch: true,
  lastSimSwapAt: null,
  recycledAt: null,
  activatedAt: new Date("2022-01-01T00:00:00Z"),
  contractActive: true,
  hasStkApplet: true,
};

describe("Number Verification Domain", () => {
  it("returns verified Allow when session matches and contract active", () => {
    const outcome = evaluateNumberVerification(baseSubscriber, baseSubscriber.msisdnHash);
    expect(outcome.devicePhoneNumberVerified).toBe(true);
    expect(outcome.decision).toBe("Allow");
  });

  it("returns false StepUp on session mismatch", () => {
    const outcome = evaluateNumberVerification(
      { ...baseSubscriber, networkSessionMatch: false },
      baseSubscriber.msisdnHash,
    );
    expect(outcome.devicePhoneNumberVerified).toBe(false);
    expect(outcome.decision).toBe("StepUp");
  });

  it("returns false StepUp when subscriber is missing", () => {
    const outcome = evaluateNumberVerification(null, baseSubscriber.msisdnHash);
    expect(outcome.devicePhoneNumberVerified).toBe(false);
    expect(outcome.riskScore).toBeGreaterThanOrEqual(70);
  });
});
