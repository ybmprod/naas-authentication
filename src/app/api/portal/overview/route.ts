import { prisma } from "@/adapters/PrismaClient";
import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";
import { getSessionFromCookies } from "@/lib/SessionCookie";

export async function GET(request: Request) {
  const correlationId = createCorrelationId(request);
  const session = await getSessionFromCookies();
  if (!session) {
    return jsonError(401, "UNAUTHENTICATED", "Sign in required.", correlationId);
  }

  const [partner, activeClients, totalCalls, deniedCalls, recentLogs, usageByEndpoint] =
    await Promise.all([
      prisma.partner.findUnique({
        where: { id: session.partnerId },
        select: { id: true, name: true, sector: true, status: true, rateLimitPm: true },
      }),
      prisma.apiClient.count({ where: { partnerId: session.partnerId, status: "ACTIVE" } }),
      prisma.usageEvent.count({ where: { partnerId: session.partnerId } }),
      prisma.auditLog.count({
        where: { partnerId: session.partnerId, decision: "Deny" },
      }),
      prisma.auditLog.findMany({
        where: { partnerId: session.partnerId },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true,
          correlationId: true,
          action: true,
          endpoint: true,
          msisdnMasked: true,
          outcome: true,
          statusCode: true,
          riskScore: true,
          decision: true,
          latencyMs: true,
          createdAt: true,
        },
      }),
      prisma.usageEvent.groupBy({
        by: ["endpoint"],
        where: { partnerId: session.partnerId },
        _sum: { units: true },
      }),
    ]);

  return jsonOk(
    {
      partner,
      metrics: {
        activeClients,
        totalCalls,
        deniedCalls,
        environment: process.env.NETWORK_ADAPTER_MODE === "live" ? "live" : "sandbox",
      },
      usageByEndpoint: usageByEndpoint.map((row) => ({
        endpoint: row.endpoint,
        units: row._sum.units ?? 0,
      })),
      recentLogs: recentLogs.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
      })),
    },
    correlationId,
  );
}
