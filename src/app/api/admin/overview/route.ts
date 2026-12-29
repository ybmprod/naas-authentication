import { prisma } from "@/adapters/PrismaClient";
import { getSecurityPosture } from "@/adapters/SecurityConfig";
import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";
import { getSessionFromCookies } from "@/lib/SessionCookie";

export async function GET(request: Request) {
  const correlationId = createCorrelationId(request);
  const session = await getSessionFromCookies();
  if (!session) {
    return jsonError(401, "UNAUTHENTICATED", "Sign in required.", correlationId);
  }
  if (session.role !== "ADMIN") {
    return jsonError(403, "PERMISSION_DENIED", "Admin role required.", correlationId);
  }

  const [partners, totalUsage, totalAudit, outboxCounts, recentOutbox, recentAudit] =
    await Promise.all([
      prisma.partner.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { users: true, apiClients: true, usageEvents: true } },
        },
      }),
      prisma.usageEvent.count(),
      prisma.auditLog.count(),
      prisma.fraudSignalOutbox.groupBy({
        by: ["status"],
        _count: { status: true },
      }),
      prisma.fraudSignalOutbox.findMany({
        orderBy: { createdAt: "desc" },
        take: 12,
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { partner: { select: { name: true } } },
      }),
    ]);

  return jsonOk(
    {
      posture: getSecurityPosture(),
      totals: {
        partners: partners.length,
        totalUsage,
        totalAudit,
        outboxByStatus: Object.fromEntries(outboxCounts.map((o) => [o.status, o._count.status])),
      },
      partners: partners.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        sector: p.sector,
        status: p.status,
        rateLimitPm: p.rateLimitPm,
        usersCount: p._count.users,
        clientsCount: p._count.apiClients,
        callsCount: p._count.usageEvents,
      })),
      recentOutbox: recentOutbox.map((e) => ({
        id: e.id,
        eventType: e.eventType,
        msisdnHash: `${e.msisdnHash.slice(0, 10)}…`,
        riskScore: e.riskScore,
        decision: e.decision,
        status: e.status,
        lastError: e.lastError,
        createdAt: e.createdAt.toISOString(),
      })),
      recentAudit: recentAudit.map((a) => ({
        id: a.id,
        partnerName: a.partner?.name ?? "System",
        action: a.action,
        endpoint: a.endpoint,
        msisdnMasked: a.msisdnMasked,
        outcome: a.outcome,
        statusCode: a.statusCode,
        decision: a.decision,
        createdAt: a.createdAt.toISOString(),
      })),
    },
    correlationId,
  );
}
