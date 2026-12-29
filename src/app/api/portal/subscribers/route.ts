import { subscriberDirectory } from "@/adapters/MockNetworkAdapter";
import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";
import { getSessionFromCookies } from "@/lib/SessionCookie";

const SANDBOX_TEST_NUMBERS: Record<string, string> = {
  "+26377****101": "+263771234101",
  "+26377****102": "+263771234102",
  "+26377****103": "+263771234103",
  "+26377****104": "+263771234104",
  "+26377****105": "+263771234105",
};

export async function GET(request: Request) {
  const correlationId = createCorrelationId(request);
  const session = await getSessionFromCookies();
  if (!session) {
    return jsonError(401, "UNAUTHENTICATED", "Sign in required.", correlationId);
  }

  const profiles = await subscriberDirectory.listSandboxProfiles();
  return jsonOk(
    {
      environment: "sandbox",
      subscribers: profiles.map((p) => ({
        id: p.id,
        label: p.label,
        scenarioNote: p.scenarioNote,
        msisdnMasked: p.msisdnMasked,
        sandboxPhoneNumber: SANDBOX_TEST_NUMBERS[p.msisdnMasked] ?? null,
        hasStkApplet: p.hasStkApplet,
      })),
    },
    correlationId,
  );
}
