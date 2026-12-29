import { prisma } from "./PrismaClient";
import type { SubscriberDirectory, SubscriberRecord } from "../domain/Types";

export class MockNetworkAdapter implements SubscriberDirectory {
  async findByMsisdnHash(msisdnHash: string): Promise<SubscriberRecord | null> {
    const row = await prisma.mockSubscriber.findUnique({
      where: { msisdnHash },
    });
    if (!row) return null;
    return {
      id: row.id,
      label: row.label,
      scenarioNote: row.scenarioNote,
      msisdnHash: row.msisdnHash,
      msisdnMasked: row.msisdnMasked,
      networkSessionMatch: row.networkSessionMatch,
      lastSimSwapAt: row.lastSimSwapAt,
      recycledAt: row.recycledAt,
      activatedAt: row.activatedAt,
      contractActive: row.contractActive,
      hasStkApplet: row.hasStkApplet,
    };
  }

  async listSandboxProfiles(): Promise<SubscriberRecord[]> {
    const rows = await prisma.mockSubscriber.findMany({
      orderBy: { msisdnMasked: "asc" },
    });
    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      scenarioNote: row.scenarioNote,
      msisdnHash: row.msisdnHash,
      msisdnMasked: row.msisdnMasked,
      networkSessionMatch: row.networkSessionMatch,
      lastSimSwapAt: row.lastSimSwapAt,
      recycledAt: row.recycledAt,
      activatedAt: row.activatedAt,
      contractActive: row.contractActive,
      hasStkApplet: row.hasStkApplet,
    }));
  }
}

export const subscriberDirectory = new MockNetworkAdapter();
