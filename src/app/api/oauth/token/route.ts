import { createCorrelationId, getClientIp, jsonError, jsonOk } from "@/lib/ApiResponse";
import { oauthTokenSchema } from "@/lib/Validation";
import { issueOAuthToken } from "@/services/OauthTokenService";
import { checkRateLimit } from "@/services/RateLimiter";

async function parseTokenBody(request: Request): Promise<Record<string, string | undefined> | null> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const text = await request.text();
    const params = new URLSearchParams(text);
    return {
      grant_type: params.get("grant_type") ?? undefined,
      client_id: params.get("client_id") ?? undefined,
      client_secret: params.get("client_secret") ?? undefined,
      scope: params.get("scope") ?? undefined,
      auth_req_id: params.get("auth_req_id") ?? undefined,
    };
  }
  return request.json().catch(() => null);
}

export async function POST(request: Request) {
  const correlationId = createCorrelationId(request);
  const ip = getClientIp(request);
  const rate = checkRateLimit(`oauth:token:${ip}`, 60, 60_000);
  if (!rate.allowed) {
    return jsonError(429, "TOO_MANY_REQUESTS", "Too many token requests.", correlationId);
  }

  const body = await parseTokenBody(request);
  const parsed = oauthTokenSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "INVALID_REQUEST", parsed.error.issues[0]?.message ?? "Invalid token request.", correlationId);
  }

  const result = await issueOAuthToken({
    grantType: parsed.data.grant_type,
    clientId: parsed.data.client_id,
    clientSecret: parsed.data.client_secret,
    scope: parsed.data.scope,
    authReqId: parsed.data.auth_req_id,
  });

  if (!result.ok) {
    return jsonError(result.status, result.code, result.message, correlationId);
  }

  return jsonOk(result.token, correlationId);
}
