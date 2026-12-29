import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

export interface CamaraErrorBody {
  status: number;
  code: string;
  message: string;
  correlationId: string;
}

export function createCorrelationId(request?: Request): string {
  const incoming = request?.headers.get("x-correlator")?.trim();
  if (incoming && /^[a-zA-Z0-9._-]{6,64}$/.test(incoming)) {
    return incoming;
  }
  return randomUUID();
}

export function jsonOk<T>(data: T, correlationId: string, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: {
      "x-correlator": correlationId,
      "Cache-Control": "no-store",
    },
  });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  correlationId: string,
): NextResponse {
  const body: CamaraErrorBody = { status, code, message, correlationId };
  return NextResponse.json(body, {
    status,
    headers: {
      "x-correlator": correlationId,
      "Cache-Control": "no-store",
    },
  });
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}
