import { prisma } from "./PrismaClient";
import type { EventEmitterPort, FraudSignalEvent } from "../domain/Types";

export class FraudSignalEmitter implements EventEmitterPort {
  async emit(event: FraudSignalEvent): Promise<void> {
    const outbox = await prisma.fraudSignalOutbox.create({
      data: {
        eventType: event.eventType,
        partnerId: event.partnerId,
        msisdnHash: event.msisdnHash,
        riskScore: event.riskScore,
        decision: event.decision,
        payloadJson: JSON.stringify(event.payload),
        status: "QUEUED",
        attempts: 0,
      },
    });

    const webhookUrl = process.env.FRAUD_ENGINE_WEBHOOK_URL?.trim();
    if (!webhookUrl) return;

    await this.deliverWebhook(outbox.id, webhookUrl, event);
  }

  private async deliverWebhook(
    outboxId: string,
    webhookUrl: string,
    event: FraudSignalEvent,
  ): Promise<void> {
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: outboxId,
          eventType: event.eventType,
          msisdnHash: event.msisdnHash,
          riskScore: event.riskScore,
          decision: event.decision,
          payload: event.payload,
          emittedAt: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(3000),
      });

      await prisma.fraudSignalOutbox.update({
        where: { id: outboxId },
        data: {
          status: response.ok ? "DELIVERED" : "FAILED",
          attempts: 1,
          lastError: response.ok ? null : `Webhook responded with HTTP ${response.status}`,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message.slice(0, 180) : "Webhook delivery failed";
      await prisma.fraudSignalOutbox.update({
        where: { id: outboxId },
        data: {
          status: "FAILED",
          attempts: 1,
          lastError: message,
        },
      });
    }
  }
}

export const fraudSignalEmitter = new FraudSignalEmitter();
