import { prisma } from "@/adapters/PrismaClient";
import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";
import { getSessionFromCookies } from "@/lib/SessionCookie";

export async function GET(request: Request) {
  const correlationId = createCorrelationId(request);
  const session = await getSessionFromCookies();
  if (!session) {
    return jsonError(401, "UNAUTHENTICATED", "Sign in required.", correlationId);
  }

  const url = new URL(request.url);
  const decisionFilter = url.searchParams.get("decision")?.trim();
  const actionFilter = url.searchParams.get("action")?.trim();

  const where: { partnerId: string; decision?: string; action?: string } = {
    partnerId: session.partnerId,
  };
  if (decisionFilter && ["Allow", "StepUp", "Deny"].includes(decisionFilter)) {
    where.decision = decisionFilter;
  }
  if (actionFilter && actionFilter !== "all") {
    where.action = actionFilter;
  }

  const logs = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 60,
    select: {
      id: true,
      correlationId: true,
      actorType: true,
      actorId: true,
      action: true,
      endpoint: true,
      msisdnMasked: true,
      msisdnHash: true,
      outcome: true,
      statusCode: true,
      riskScore: true,
      decision: true,
      latencyMs: true,
      environment: true,
      createdAt: true,
    },
  });

  return jsonOk(
    {
      logs: logs.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
      })),
    },
    correlationId,
  );
}
