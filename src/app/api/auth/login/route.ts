import { createCorrelationId, getClientIp, jsonError, jsonOk } from "@/lib/ApiResponse";
import { setSessionCookie } from "@/lib/SessionCookie";
import { loginSchema } from "@/lib/Validation";
import { loginUser } from "@/services/AuthService";
import { checkRateLimit } from "@/services/RateLimiter";

export async function POST(request: Request) {
  const correlationId = createCorrelationId(request);
  const ip = getClientIp(request);
  const rate = checkRateLimit(`auth:login:${ip}`, 20, 60_000);
  if (!rate.allowed) {
    return jsonError(429, "TOO_MANY_REQUESTS", "Too many login attempts. Please wait a moment.", correlationId);
  }

  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "INVALID_ARGUMENT", "Enter a valid email and password.", correlationId);
  }

  const session = await loginUser(parsed.data.email, parsed.data.password);
  if (!session) {
    return jsonError(401, "UNAUTHENTICATED", "Invalid email or password.", correlationId);
  }

  await setSessionCookie(session);
  return jsonOk({ user: session }, correlationId);
}
