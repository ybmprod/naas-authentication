import { prisma } from "./PrismaClient";
import type { UsageMeterPort } from "../domain/Types";

export class UsageMeteringAdapter implements UsageMeterPort {
  async record(
    partnerId: string,
    clientId: string,
    endpoint: string,
    billable = true,
  ): Promise<void> {
    await prisma.usageEvent.create({
      data: {
        partnerId,
        clientId,
        endpoint,
        units: 1,
        billable,
      },
    });
  }
}

export const usageMeter = new UsageMeteringAdapter();
