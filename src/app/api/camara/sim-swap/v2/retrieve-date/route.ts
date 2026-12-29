import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";
import { authorizeCamaraRequest } from "@/lib/GatewayGuard";
import { simSwapRetrieveDateSchema } from "@/lib/Validation";
import { runSimSwapRetrieveDate } from "@/services/CamaraGatewayService";

const ENDPOINT = "/sim-swap/v2/retrieve-date";
const REQUIRED_SCOPE = "sim-swap:retrieve-date";

export async function POST(request: Request) {
  const correlationId = createCorrelationId(request);
  const auth = await authorizeCamaraRequest(request, REQUIRED_SCOPE, ENDPOINT, correlationId);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = simSwapRetrieveDateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "INVALID_ARGUMENT", parsed.error.issues[0]?.message ?? "Invalid payload.", correlationId);
  }

  const result = await runSimSwapRetrieveDate(
    {
      partnerId: auth.claims.partnerId,
      actorType: "client",
      actorId: auth.claims.clientId,
      correlationId,
    },
    parsed.data.phoneNumber,
  );

  if (!result.ok) {
    return jsonError(result.status, result.code, result.message, correlationId);
  }
  return jsonOk(result.data, correlationId);
}
