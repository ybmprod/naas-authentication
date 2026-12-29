import { prisma } from "./PrismaClient";
import type { AuditEntryInput, AuditSink } from "../domain/Types";

export class AuditRepository implements AuditSink {
  async record(entry: AuditEntryInput): Promise<void> {
    await prisma.auditLog.create({
      data: {
        correlationId: entry.correlationId,
        partnerId: entry.partnerId,
        actorType: entry.actorType,
        actorId: entry.actorId,
        action: entry.action,
        endpoint: entry.endpoint,
        msisdnHash: entry.msisdnHash ?? null,
        msisdnMasked: entry.msisdnMasked ?? null,
        outcome: entry.outcome,
        statusCode: entry.statusCode,
        riskScore: entry.riskScore ?? null,
        decision: entry.decision ?? null,
        latencyMs: entry.latencyMs,
        environment: process.env.NETWORK_ADAPTER_MODE === "live" ? "live" : "sandbox",
        metadataJson: entry.metadata ? JSON.stringify(entry.metadata) : null,
      },
    });
  }
}

export const auditSink = new AuditRepository();
