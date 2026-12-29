import { describe, expect, it } from "vitest";
import { evaluateSimSwapCheck, evaluateSimSwapDate } from "@/domain/SimSwap";
import { hashMsisdn } from "@/domain/Msisdn";
import type { SubscriberRecord } from "@/domain/Types";

const now = new Date("2026-12-29T12:00:00Z");

const subscriber: SubscriberRecord = {
  id: "sub-2",
  label: "Swap",
  scenarioNote: "Swap",
  msisdnHash: hashMsisdn("+263771234102"),
  msisdnMasked: "+26377****102",
  networkSessionMatch: true,
  lastSimSwapAt: new Date("2026-12-28T18:00:00Z"), // 18h ago
  recycledAt: null,
  activatedAt: new Date("2023-01-01T00:00:00Z"),
  contractActive: true,
  hasStkApplet: false,
};

describe("SIM Swap Domain", () => {
  it("flags swap true inside maxAge window and Deny within 48h", () => {
    const res = evaluateSimSwapCheck(subscriber, 24, now);
    expect(res.swapped).toBe(true);
    expect(res.decision).toBe("Deny");
    expect(res.hoursSinceSwap).toBe(18);
  });

  it("returns swapped false when maxAge is shorter than time since swap", () => {
    const res = evaluateSimSwapCheck(subscriber, 12, now);
    expect(res.swapped).toBe(false);
    expect(res.decision).toBe("Allow");
  });

  it("returns ISO timestamp for retrieve-date", () => {
    const res = evaluateSimSwapDate(subscriber, now);
    expect(res.latestSimChange).toBe("2026-12-28T18:00:00.000Z");
    expect(res.decision).toBe("Deny");
  });
});
