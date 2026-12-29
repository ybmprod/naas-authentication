import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";
import { getSessionFromCookies } from "@/lib/SessionCookie";
import { sandboxExecuteSchema } from "@/lib/Validation";
import { hashMsisdn, normalizePhoneNumber } from "@/domain/Msisdn";
import {
  runKycTenureCheck,
  runNumberRecyclingCheck,
  runNumberVerification,
  runSimSwapCheck,
  runSimSwapRetrieveDate,
} from "@/services/CamaraGatewayService";

export async function POST(request: Request) {
  const correlationId = createCorrelationId(request);
  const session = await getSessionFromCookies();
  if (!session) {
    return jsonError(401, "UNAUTHENTICATED", "Sign in required.", correlationId);
  }

  const body = await request.json().catch(() => null);
  const parsed = sandboxExecuteSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "INVALID_ARGUMENT", parsed.error.issues[0]?.message ?? "Invalid sandbox request.", correlationId);
  }

  const actor = {
    partnerId: session.partnerId,
    actorType: "user" as const,
    actorId: session.userId,
    correlationId,
  };

  const { endpoint, phoneNumber, useHashedInput, maxAge, referenceDate, tenureDate } = parsed.data;
  const normalized = normalizePhoneNumber(phoneNumber);
  if (!normalized) {
    return jsonError(400, "INVALID_ARGUMENT", "Use E.164 format such as +263771234101.", correlationId);
  }

  let requestPreview: Record<string, unknown> = { phoneNumber: normalized };
  let result;

  if (endpoint === "/number-verification/v2/verify") {
    const payload = useHashedInput
      ? { hashedPhoneNumber: hashMsisdn(normalized) }
      : { phoneNumber: normalized };
    requestPreview = payload;
    result = await runNumberVerification(actor, payload);
  } else if (endpoint === "/sim-swap/v2/check") {
    requestPreview = { phoneNumber: normalized, maxAge };
    result = await runSimSwapCheck(actor, normalized, maxAge);
  } else if (endpoint === "/sim-swap/v2/retrieve-date") {
    result = await runSimSwapRetrieveDate(actor, normalized);
  } else if (endpoint === "/number-recycling/v1/check") {
    const ref = referenceDate || new Date(Date.now() - 90 * 86400_000).toISOString().slice(0, 10);
    requestPreview = { phoneNumber: normalized, referenceDate: ref };
    result = await runNumberRecyclingCheck(actor, normalized, ref);
  } else {
    const tDate = tenureDate || new Date(Date.now() - 180 * 86400_000).toISOString().slice(0, 10);
    requestPreview = { phoneNumber: normalized, tenureDate: tDate };
    result = await runKycTenureCheck(actor, normalized, tDate);
  }

  if (!result.ok) {
    return jsonError(result.status, result.code, result.message, correlationId);
  }

  return jsonOk(
    {
      endpoint,
      correlationId,
      environment: "sandbox",
      requestPayload: requestPreview,
      responsePayload: result.data,
      advisory: result.advisory,
    },
    correlationId,
  );
}
