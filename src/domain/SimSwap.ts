import type { RiskDecision, SubscriberRecord } from "./Types";

export const DEFAULT_MAX_AGE_HOURS = 240;
export const MIN_MAX_AGE_HOURS = 1;
export const MAX_MAX_AGE_HOURS = 2400;

export interface SimSwapCheckOutcome {
  swapped: boolean;
  hoursSinceSwap: number | null;
  riskScore: number;
  decision: RiskDecision;
}

export interface SimSwapDateOutcome {
  latestSimChange: string | null;
  riskScore: number;
  decision: RiskDecision;
}

export function evaluateSimSwapCheck(
  subscriber: SubscriberRecord | null,
  maxAgeHours: number = DEFAULT_MAX_AGE_HOURS,
  now: Date = new Date(),
): SimSwapCheckOutcome {
  if (!subscriber || !subscriber.lastSimSwapAt) {
    return {
      swapped: false,
      hoursSinceSwap: null,
      riskScore: subscriber ? 10 : 55,
      decision: subscriber ? "Allow" : "StepUp",
    };
  }

  const diffMs = now.getTime() - subscriber.lastSimSwapAt.getTime();
  const hoursSinceSwap = Math.max(0, Math.floor(diffMs / 3600_000));
  const swapped = diffMs >= 0 && diffMs <= maxAgeHours * 3600_000;

  if (swapped) {
    const score = hoursSinceSwap <= 24 ? 90 : hoursSinceSwap <= 72 ? 78 : 65;
    return {
      swapped: true,
      hoursSinceSwap,
      riskScore: score,
      decision: hoursSinceSwap <= 48 ? "Deny" : "StepUp",
    };
  }

  return {
    swapped: false,
    hoursSinceSwap,
    riskScore: 12,
    decision: "Allow",
  };
}

export function evaluateSimSwapDate(
  subscriber: SubscriberRecord | null,
  now: Date = new Date(),
): SimSwapDateOutcome {
  if (!subscriber) {
    return { latestSimChange: null, riskScore: 55, decision: "StepUp" };
  }
  if (!subscriber.lastSimSwapAt) {
    return { latestSimChange: null, riskScore: 10, decision: "Allow" };
  }

  const hoursAgo = Math.max(0, (now.getTime() - subscriber.lastSimSwapAt.getTime()) / 3600_000);
  const riskScore = hoursAgo <= 48 ? 88 : hoursAgo <= 168 ? 60 : 12;
  const decision: RiskDecision = riskScore >= 80 ? "Deny" : riskScore >= 50 ? "StepUp" : "Allow";

  return {
    latestSimChange: subscriber.lastSimSwapAt.toISOString(),
    riskScore,
    decision,
  };
}
