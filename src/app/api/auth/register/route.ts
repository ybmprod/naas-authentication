import { createCorrelationId, getClientIp, jsonError, jsonOk } from "@/lib/ApiResponse";
import { setSessionCookie } from "@/lib/SessionCookie";
import { registerSchema } from "@/lib/Validation";
import { registerPartnerUser } from "@/services/AuthService";
import { checkRateLimit } from "@/services/RateLimiter";

export async function POST(request: Request) {
  const correlationId = createCorrelationId(request);
  const ip = getClientIp(request);
  const rate = checkRateLimit(`auth:register:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return jsonError(429, "TOO_MANY_REQUESTS", "Too many registration attempts. Please try again shortly.", correlationId);
  }

  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Please complete all required fields.";
    return jsonError(400, "INVALID_ARGUMENT", first, correlationId);
  }

  const result = await registerPartnerUser(parsed.data);
  if (!result.ok) {
    return jsonError(409, "ALREADY_EXISTS", result.message, correlationId);
  }

  await setSessionCookie(result.session);
  return jsonOk({ user: result.session }, correlationId, 201);
}
