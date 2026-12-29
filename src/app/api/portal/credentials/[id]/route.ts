import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";
import { getSessionFromCookies } from "@/lib/SessionCookie";
import { updateClientSchema } from "@/lib/Validation";
import { updatePartnerClient } from "@/services/PartnerService";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const correlationId = createCorrelationId(request);
  const session = await getSessionFromCookies();
  if (!session) {
    return jsonError(401, "UNAUTHENTICATED", "Sign in required.", correlationId);
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateClientSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "INVALID_ARGUMENT", parsed.error.issues[0]?.message ?? "Invalid update payload.", correlationId);
  }

  const result = await updatePartnerClient({
    id,
    partnerId: session.partnerId,
    actorUserId: session.userId,
    status: parsed.data.status,
    scopes: parsed.data.scopes,
    rotateSecret: parsed.data.rotateSecret,
  });

  if (!result.ok) {
    return jsonError(result.status, result.status === 404 ? "NOT_FOUND" : "INVALID_ARGUMENT", result.message, correlationId);
  }
  return jsonOk({ client: result.client }, correlationId);
}
