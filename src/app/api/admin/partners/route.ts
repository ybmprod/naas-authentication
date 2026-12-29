import { randomUUID } from "node:crypto";
import { prisma } from "@/adapters/PrismaClient";
import { auditSink } from "@/adapters/AuditRepository";
import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";
import { getSessionFromCookies } from "@/lib/SessionCookie";
import { updatePartnerStatusSchema } from "@/lib/Validation";

export async function PATCH(request: Request) {
  const correlationId = createCorrelationId(request);
  const session = await getSessionFromCookies();
  if (!session) {
    return jsonError(401, "UNAUTHENTICATED", "Sign in required.", correlationId);
  }
  if (session.role !== "ADMIN") {
    return jsonError(403, "PERMISSION_DENIED", "Admin role required.", correlationId);
  }

  const body = await request.json().catch(() => null);
  const parsed = updatePartnerStatusSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "INVALID_ARGUMENT", "Provide valid partnerId and status.", correlationId);
  }

  if (parsed.data.partnerId === session.partnerId && parsed.data.status === "SUSPENDED") {
    return jsonError(400, "INVALID_ARGUMENT", "Cannot suspend your own operator organization.", correlationId);
  }

  const updated = await prisma.partner.update({
    where: { id: parsed.data.partnerId },
    data: { status: parsed.data.status },
    select: { id: true, name: true, status: true },
  });

  await auditSink.record({
    correlationId: randomUUID(),
    partnerId: updated.id,
    actorType: "user",
    actorId: session.userId,
    action: "admin.partner_status",
    endpoint: "/api/admin/partners",
    outcome: updated.status,
    statusCode: 200,
    latencyMs: 0,
    metadata: { partnerName: updated.name },
  });

  return jsonOk({ partner: updated }, correlationId);
}
