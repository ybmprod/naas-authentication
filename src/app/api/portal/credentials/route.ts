import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";
import { getSessionFromCookies } from "@/lib/SessionCookie";
import { createClientSchema } from "@/lib/Validation";
import { createPartnerClient, listPartnerClients } from "@/services/PartnerService";

export async function GET(request: Request) {
  const correlationId = createCorrelationId(request);
  const session = await getSessionFromCookies();
  if (!session) {
    return jsonError(401, "UNAUTHENTICATED", "Sign in required.", correlationId);
  }
  const clients = await listPartnerClients(session.partnerId);
  return jsonOk({ clients }, correlationId);
}

export async function POST(request: Request) {
  const correlationId = createCorrelationId(request);
  const session = await getSessionFromCookies();
  if (!session) {
    return jsonError(401, "UNAUTHENTICATED", "Sign in required.", correlationId);
  }

  const body = await request.json().catch(() => null);
  const parsed = createClientSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "INVALID_ARGUMENT", parsed.error.issues[0]?.message ?? "Invalid client request.", correlationId);
  }

  const result = await createPartnerClient({
    partnerId: session.partnerId,
    actorUserId: session.userId,
    name: parsed.data.name,
    scopes: parsed.data.scopes,
  });

  if (!result.ok) {
    return jsonError(400, "INVALID_SCOPE", result.message, correlationId);
  }
  return jsonOk({ client: result.client }, correlationId, 201);
}
