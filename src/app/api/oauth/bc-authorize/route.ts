import { createCorrelationId, getClientIp, jsonError, jsonOk } from "@/lib/ApiResponse";
import { bcAuthorizeSchema } from "@/lib/Validation";
import { initiateCibaRequest } from "@/services/OauthTokenService";
import { checkRateLimit } from "@/services/RateLimiter";

export async function POST(request: Request) {
  const correlationId = createCorrelationId(request);
  const ip = getClientIp(request);
  const rate = checkRateLimit(`oauth:ciba:${ip}`, 40, 60_000);
  if (!rate.allowed) {
    return jsonError(429, "TOO_MANY_REQUESTS", "Too many authorization requests.", correlationId);
  }

  const body = await request.json().catch(() => null);
  const parsed = bcAuthorizeSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "INVALID_REQUEST", parsed.error.issues[0]?.message ?? "Invalid CIBA payload.", correlationId);
  }

  const result = await initiateCibaRequest({
    clientId: parsed.data.client_id,
    clientSecret: parsed.data.client_secret,
    loginHint: parsed.data.login_hint,
    scope: parsed.data.scope,
  });

  if (!result.ok) {
    return jsonError(401, "UNAUTHENTICATED", result.error, correlationId);
  }

  return jsonOk(
    {
      auth_req_id: result.auth_req_id,
      expires_in: result.expires_in,
      interval: result.interval,
    },
    correlationId,
  );
}
