import { createCorrelationId, jsonOk } from "@/lib/ApiResponse";
import { clearSessionCookie } from "@/lib/SessionCookie";

export async function POST(request: Request) {
  const correlationId = createCorrelationId(request);
  await clearSessionCookie();
  return jsonOk({ signedOut: true }, correlationId);
}
