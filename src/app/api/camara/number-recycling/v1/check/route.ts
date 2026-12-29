import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";
import { authorizeCamaraRequest } from "@/lib/GatewayGuard";
import { numberRecyclingSchema } from "@/lib/Validation";
import { runNumberRecyclingCheck } from "@/services/CamaraGatewayService";

const ENDPOINT = "/number-recycling/v1/check";
const REQUIRED_SCOPE = "number-recycling:check";

export async function POST(request: Request) {
  const correlationId = createCorrelationId(request);
  const auth = await authorizeCamaraRequest(request, REQUIRED_SCOPE, ENDPOINT, correlationId);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = numberRecyclingSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "INVALID_ARGUMENT", parsed.error.issues[0]?.message ?? "Invalid payload.", correlationId);
  }

  const result = await runNumberRecyclingCheck(
    {
      partnerId: auth.claims.partnerId,
      actorType: "client",
      actorId: auth.claims.clientId,
      correlationId,
    },
    parsed.data.phoneNumber,
    parsed.data.referenceDate,
  );

  if (!result.ok) {
    return jsonError(result.status, result.code, result.message, correlationId);
  }
  return jsonOk(result.data, correlationId);
}
