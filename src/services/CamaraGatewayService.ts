import { subscriberDirectory } from "../adapters/MockNetworkAdapter";
import { auditSink } from "../adapters/AuditRepository";
import { usageMeter } from "../adapters/UsageMetering";
import { fraudSignalEmitter } from "../adapters/FraudSignalEmitter";
import { resolveMsisdnIdentifier } from "../domain/Msisdn";
import { evaluateNumberVerification } from "../domain/NumberVerification";
import { evaluateSimSwapCheck, evaluateSimSwapDate } from "../domain/SimSwap";
import { evaluateKycTenure, evaluateNumberRecycling } from "../domain/RiskSignals";
import type { RiskDecision } from "../domain/Types";

export interface CallActor {
  partnerId: string;
  actorType: "client" | "user";
  actorId: string;
  correlationId: string;
}

export async function runNumberVerification(
  actor: CallActor,
  input: { phoneNumber?: string; hashedPhoneNumber?: string },
) {
  const started = Date.now();
  const resolved = resolveMsisdnIdentifier(input);
  if (!resolved) {
    return { ok: false as const, status: 400, code: "INVALID_ARGUMENT", message: "Provide valid E.164 phoneNumber or 64-char SHA-256 hashedPhoneNumber." };
  }

  const subscriber = await subscriberDirectory.findByMsisdnHash(resolved.msisdnHash);
  const outcome = evaluateNumberVerification(subscriber, resolved.msisdnHash);
  const latencyMs = Math.max(1, Date.now() - started);

  await recordOutcome(actor, "/number-verification/v2/verify", "number-verification.verify", resolved, {
    outcome: outcome.devicePhoneNumberVerified ? "Verified" : "Unverified",
    riskScore: outcome.riskScore,
    decision: outcome.decision,
    latencyMs,
    eventType: outcome.devicePhoneNumberVerified ? "naas.number_verification.matched" : "naas.number_verification.mismatch",
    payload: { devicePhoneNumberVerified: outcome.devicePhoneNumberVerified, reason: outcome.reason },
  });

  return {
    ok: true as const,
    data: { devicePhoneNumberVerified: outcome.devicePhoneNumberVerified },
    advisory: { riskScore: outcome.riskScore, decision: outcome.decision, latencyMs },
  };
}

export async function runSimSwapCheck(actor: CallActor, phoneNumber: string, maxAge: number) {
  const started = Date.now();
  const resolved = resolveMsisdnIdentifier({ phoneNumber });
  if (!resolved) {
    return { ok: false as const, status: 400, code: "INVALID_ARGUMENT", message: "phoneNumber must be in E.164 format (e.g. +263771234101)." };
  }

  const subscriber = await subscriberDirectory.findByMsisdnHash(resolved.msisdnHash);
  const outcome = evaluateSimSwapCheck(subscriber, maxAge);
  const latencyMs = Math.max(1, Date.now() - started);

  await recordOutcome(actor, "/sim-swap/v2/check", "sim-swap.check", resolved, {
    outcome: outcome.swapped ? "Swapped" : "NoSwap",
    riskScore: outcome.riskScore,
    decision: outcome.decision,
    latencyMs,
    eventType: outcome.swapped ? "naas.sim_swap.detected" : "naas.sim_swap.clear",
    payload: { swapped: outcome.swapped, maxAge, hoursSinceSwap: outcome.hoursSinceSwap },
  });

  return {
    ok: true as const,
    data: { swapped: outcome.swapped },
    advisory: { riskScore: outcome.riskScore, decision: outcome.decision, latencyMs },
  };
}

export async function runSimSwapRetrieveDate(actor: CallActor, phoneNumber: string) {
  const started = Date.now();
  const resolved = resolveMsisdnIdentifier({ phoneNumber });
  if (!resolved) {
    return { ok: false as const, status: 400, code: "INVALID_ARGUMENT", message: "phoneNumber must be in E.164 format." };
  }

  const subscriber = await subscriberDirectory.findByMsisdnHash(resolved.msisdnHash);
  const outcome = evaluateSimSwapDate(subscriber);
  const latencyMs = Math.max(1, Date.now() - started);

  await recordOutcome(actor, "/sim-swap/v2/retrieve-date", "sim-swap.retrieve-date", resolved, {
    outcome: outcome.latestSimChange ? "DateReturned" : "NoHistory",
    riskScore: outcome.riskScore,
    decision: outcome.decision,
    latencyMs,
    eventType: "naas.sim_swap.date_queried",
    payload: { latestSimChange: outcome.latestSimChange },
  });

  return {
    ok: true as const,
    data: { latestSimChange: outcome.latestSimChange },
    advisory: { riskScore: outcome.riskScore, decision: outcome.decision, latencyMs },
  };
}

export async function runNumberRecyclingCheck(actor: CallActor, phoneNumber: string, referenceDateRaw: string) {
  const started = Date.now();
  const resolved = resolveMsisdnIdentifier({ phoneNumber });
  if (!resolved) {
    return { ok: false as const, status: 400, code: "INVALID_ARGUMENT", message: "phoneNumber must be in E.164 format." };
  }

  const referenceDate = new Date(referenceDateRaw);
  const subscriber = await subscriberDirectory.findByMsisdnHash(resolved.msisdnHash);
  const outcome = evaluateNumberRecycling(subscriber, referenceDate);
  const latencyMs = Math.max(1, Date.now() - started);

  await recordOutcome(actor, "/number-recycling/v1/check", "number-recycling.check", resolved, {
    outcome: outcome.phoneNumberRecycled ? "Recycled" : "Unchanged",
    riskScore: outcome.riskScore,
    decision: outcome.decision,
    latencyMs,
    eventType: outcome.phoneNumberRecycled ? "naas.number_recycling.detected" : "naas.number_recycling.clear",
    payload: { phoneNumberRecycled: outcome.phoneNumberRecycled, referenceDate: referenceDate.toISOString() },
  });

  return {
    ok: true as const,
    data: {
      phoneNumberRecycled: outcome.phoneNumberRecycled,
      riskScore: outcome.riskScore,
      decision: outcome.decision,
    },
    advisory: { riskScore: outcome.riskScore, decision: outcome.decision, latencyMs },
  };
}

export async function runKycTenureCheck(actor: CallActor, phoneNumber: string, tenureDateRaw: string) {
  const started = Date.now();
  const resolved = resolveMsisdnIdentifier({ phoneNumber });
  if (!resolved) {
    return { ok: false as const, status: 400, code: "INVALID_ARGUMENT", message: "phoneNumber must be in E.164 format." };
  }

  const tenureDate = new Date(tenureDateRaw);
  const subscriber = await subscriberDirectory.findByMsisdnHash(resolved.msisdnHash);
  const outcome = evaluateKycTenure(subscriber, tenureDate);
  const latencyMs = Math.max(1, Date.now() - started);

  await recordOutcome(actor, "/kyc-tenure/v1/check", "kyc-tenure.check", resolved, {
    outcome: outcome.tenureDateCheck ? "TenureMet" : "TenureBelowThreshold",
    riskScore: outcome.riskScore,
    decision: outcome.decision,
    latencyMs,
    eventType: "naas.kyc_tenure.checked",
    payload: { tenureDateCheck: outcome.tenureDateCheck, tenureMonths: outcome.tenureMonths, contractActive: outcome.contractActive },
  });

  return {
    ok: true as const,
    data: {
      tenureDateCheck: outcome.tenureDateCheck,
      tenureMonths: outcome.tenureMonths,
      contractActive: outcome.contractActive,
      riskScore: outcome.riskScore,
      decision: outcome.decision,
    },
    advisory: { riskScore: outcome.riskScore, decision: outcome.decision, latencyMs },
  };
}

async function recordOutcome(
  actor: CallActor,
  endpoint: string,
  action: string,
  resolved: { msisdnHash: string; msisdnMasked: string },
  details: {
    outcome: string;
    riskScore: number;
    decision: RiskDecision;
    latencyMs: number;
    eventType: string;
    payload: Record<string, string | number | boolean | null>;
  },
) {
  await Promise.all([
    auditSink.record({
      correlationId: actor.correlationId,
      partnerId: actor.partnerId,
      actorType: actor.actorType,
      actorId: actor.actorId,
      action,
      endpoint,
      msisdnHash: resolved.msisdnHash,
      msisdnMasked: resolved.msisdnMasked,
      outcome: details.outcome,
      statusCode: 200,
      riskScore: details.riskScore,
      decision: details.decision,
      latencyMs: details.latencyMs,
    }),
    usageMeter.record(actor.partnerId, actor.actorId, endpoint, true),
    fraudSignalEmitter.emit({
      eventType: details.eventType,
      partnerId: actor.partnerId,
      msisdnHash: resolved.msisdnHash,
      riskScore: details.riskScore,
      decision: details.decision,
      payload: {
        endpoint,
        actorId: actor.actorId,
        ...details.payload,
      },
    }),
  ]);
}
