import type { RiskDecision, SubscriberRecord } from "./Types";

export interface NumberRecyclingOutcome {
  phoneNumberRecycled: boolean;
  recycledAt: string | null;
  riskScore: number;
  decision: RiskDecision;
}

export interface KycTenureOutcome {
  tenureDateCheck: boolean;
  tenureMonths: number;
  contractActive: boolean;
  riskScore: number;
  decision: RiskDecision;
}

export function evaluateNumberRecycling(
  subscriber: SubscriberRecord | null,
  referenceDate: Date,
): NumberRecyclingOutcome {
  if (!subscriber) {
    return {
      phoneNumberRecycled: false,
      recycledAt: null,
      riskScore: 55,
      decision: "StepUp",
    };
  }

  if (!subscriber.recycledAt) {
    return {
      phoneNumberRecycled: false,
      recycledAt: null,
      riskScore: 10,
      decision: "Allow",
    };
  }

  const recycled = subscriber.recycledAt.getTime() >= referenceDate.getTime();
  return {
    phoneNumberRecycled: recycled,
    recycledAt: subscriber.recycledAt.toISOString(),
    riskScore: recycled ? 82 : 14,
    decision: recycled ? "Deny" : "Allow",
  };
}

export function evaluateKycTenure(
  subscriber: SubscriberRecord | null,
  tenureDate: Date,
  now: Date = new Date(),
): KycTenureOutcome {
  if (!subscriber) {
    return {
      tenureDateCheck: false,
      tenureMonths: 0,
      contractActive: false,
      riskScore: 65,
      decision: "StepUp",
    };
  }

  const tenureMs = Math.max(0, now.getTime() - subscriber.activatedAt.getTime());
  const tenureMonths = Math.floor(tenureMs / (30.44 * 86400_000));
  const tenureDateCheck = subscriber.contractActive && subscriber.activatedAt.getTime() <= tenureDate.getTime();

  let riskScore = 10;
  if (!subscriber.contractActive) riskScore = 85;
  else if (tenureMonths < 1) riskScore = 62;
  else if (!tenureDateCheck) riskScore = 45;
  else if (tenureMonths < 6) riskScore = 38;

  const decision: RiskDecision = riskScore >= 80 ? "Deny" : riskScore >= 40 ? "StepUp" : "Allow";

  return {
    tenureDateCheck,
    tenureMonths,
    contractActive: subscriber.contractActive,
    riskScore,
    decision,
  };
}
