import { describe, expect, it } from "vitest";
import { evaluateKycTenure, evaluateNumberRecycling } from "@/domain/RiskSignals";
import { hashMsisdn } from "@/domain/Msisdn";
import type { SubscriberRecord } from "@/domain/Types";

const now = new Date("2026-12-29T12:00:00Z");

const recycledSub: SubscriberRecord = {
  id: "sub-4",
  label: "Recycled",
  scenarioNote: "Recycled",
  msisdnHash: hashMsisdn("+263771234104"),
  msisdnMasked: "+26377****104",
  networkSessionMatch: true,
  lastSimSwapAt: new Date("2026-11-24T00:00:00Z"),
  recycledAt: new Date("2026-11-24T00:00:00Z"),
  activatedAt: new Date("2026-11-24T00:00:00Z"),
  contractActive: true,
  hasStkApplet: false,
};

describe("Risk Signals Domain", () => {
  it("detects number recycling when recycled after reference date", () => {
    const res = evaluateNumberRecycling(recycledSub, new Date("2026-09-01T00:00:00Z"));
    expect(res.phoneNumberRecycled).toBe(true);
    expect(res.decision).toBe("Deny");
  });

  it("allows number when recycled before reference date", () => {
    const res = evaluateNumberRecycling(recycledSub, new Date("2026-12-20T00:00:00Z"));
    expect(res.phoneNumberRecycled).toBe(false);
    expect(res.decision).toBe("Allow");
  });

  it("flags low tenure subscribers as StepUp", () => {
    const res = evaluateKycTenure(recycledSub, new Date("2026-01-01T00:00:00Z"), now);
    expect(res.tenureDateCheck).toBe(false);
    expect(res.decision).toBe("StepUp");
  });
});
