import { prisma } from "@/adapters/PrismaClient";
import { createCorrelationId, jsonError, jsonOk } from "@/lib/ApiResponse";

export async function GET(request: Request) {
  const correlationId = createCorrelationId(request);
  try {
    await prisma.$queryRaw`SELECT 1`;
    return jsonOk(
      {
        status: "ok",
        service: "opengate-naas-gateway",
        adapterMode: process.env.NETWORK_ADAPTER_MODE === "live" ? "live" : "sandbox",
        timestamp: new Date().toISOString(),
      },
      correlationId,
    );
  } catch {
    return jsonError(503, "SERVICE_UNAVAILABLE", "Database health check failed.", correlationId);
  }
}
