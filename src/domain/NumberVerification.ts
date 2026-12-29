import type { RiskDecision, SubscriberRecord } from "./Types";

export interface NumberVerificationOutcome {
  devicePhoneNumberVerified: boolean;
  riskScore: number;
  decision: RiskDecision;
  reason: string;
}

export function evaluateNumberVerification(
  subscriber: SubscriberRecord | null,
  submittedHash: string,
): NumberVerificationOutcome {
  if (!subscriber) {
    return {
      devicePhoneNumberVerified: false,
      riskScore: 70,
      decision: "StepUp",
      reason: "Subscriber not found in operator session directory",
    };
  }

  const hashMatches = subscriber.msisdnHash === submittedHash;
  const verified = hashMatches && subscriber.networkSessionMatch && subscriber.contractActive;

  if (verified) {
    return {
      devicePhoneNumberVerified: true,
      riskScore: 8,
      decision: "Allow",
      reason: "Active network session matches submitted subscriber identifier",
    };
  }

  return {
    devicePhoneNumberVerified: false,
    riskScore: 78,
    decision: "StepUp",
    reason: subscriber.contractActive
      ? "Network session mismatch detected"
      : "Subscriber contract is inactive",
  };
}
