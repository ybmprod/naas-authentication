import { prisma } from "../adapters/PrismaClient";
import { hasRequiredScope } from "../domain/PartnerScopes";
import { verifyAccessToken, type AccessTokenClaims } from "../services/OauthTokenService";
import { checkRateLimit } from "../services/RateLimiter";
import { jsonError } from "./ApiResponse";
import { auditSink } from "../adapters/AuditRepository";

export async function authorizeCamaraRequest(
  request: Request,
  requiredScope: string,
  endpoint: string,
  correlationId: string,
): Promise<{ ok: true; claims: AccessTokenClaims } | { ok: false; response: Response }> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      response: jsonError(401, "UNAUTHENTICATED", "Missing Bearer access token.", correlationId),
    };
  }

  const token = authHeader.slice(7).trim();
  const claims = await verifyAccessToken(token);
  if (!claims) {
    return {
      ok: false,
      response: jsonError(401, "UNAUTHENTICATED", "Invalid or expired access token.", correlationId),
    };
  }

  const partner = await prisma.partner.findUnique({ where: { id: claims.partnerId } });
  if (!partner || partner.status !== "ACTIVE") {
    return {
      ok: false,
      response: jsonError(403, "PERMISSION_DENIED", "Partner account is suspended.", correlationId),
    };
  }

  const rate = checkRateLimit(`partner:${partner.id}`, partner.rateLimitPm);
  if (!rate.allowed) {
    return {
      ok: false,
      response: jsonError(
        429,
        "TOO_MANY_REQUESTS",
        `Rate limit exceeded. Retry in ${rate.retryAfterSeconds}s.`,
        correlationId,
      ),
    };
  }

  if (!hasRequiredScope(claims.scopes, requiredScope)) {
    await auditSink.record({
      correlationId,
      partnerId: claims.partnerId,
      actorType: "client",
      actorId: claims.clientId,
      action: "scope.denied",
      endpoint,
      outcome: "Forbidden",
      statusCode: 403,
      latencyMs: 0,
      metadata: { requiredScope },
    });
    return {
      ok: false,
      response: jsonError(
        403,
        "PERMISSION_DENIED",
        `Missing required scope: ${requiredScope}.`,
        correlationId,
      ),
    };
  }

  return { ok: true, claims };
}
