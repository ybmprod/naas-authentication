import { randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../adapters/PrismaClient";
import { auditSink } from "../adapters/AuditRepository";
import { isKnownScope, parseStoredScopes } from "../domain/PartnerScopes";

export function generateClientId(): string {
  return `og_${randomBytes(8).toString("hex")}`;
}

export function generateClientSecret(): string {
  return `ogs_${randomBytes(24).toString("base64url")}`;
}

export async function listPartnerClients(partnerId: string) {
  const clients = await prisma.apiClient.findMany({
    where: { partnerId },
    orderBy: { createdAt: "desc" },
  });
  return clients.map((c) => ({
    id: c.id,
    clientId: c.clientId,
    name: c.name,
    scopes: parseStoredScopes(c.scopesJson),
    status: c.status,
    lastUsedAt: c.lastUsedAt?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
  }));
}

export async function createPartnerClient(input: {
  partnerId: string;
  actorUserId: string;
  name: string;
  scopes: string[];
}) {
  const validScopes = Array.from(new Set(input.scopes.filter((s) => isKnownScope(s))));
  if (validScopes.length === 0) {
    return { ok: false as const, message: "Select at least one valid CAMARA scope." };
  }

  const clientId = generateClientId();
  const plainSecret = generateClientSecret();
  const secretHash = await bcrypt.hash(plainSecret, 10);

  const created = await prisma.apiClient.create({
    data: {
      clientId,
      secretHash,
      name: input.name,
      scopesJson: JSON.stringify(validScopes),
      status: "ACTIVE",
      partnerId: input.partnerId,
    },
  });

  await auditSink.record({
    correlationId: randomUUID(),
    partnerId: input.partnerId,
    actorType: "user",
    actorId: input.actorUserId,
    action: "client.created",
    endpoint: "/api/portal/credentials",
    outcome: "Created",
    statusCode: 201,
    latencyMs: 0,
    metadata: { clientId: created.clientId },
  });

  return {
    ok: true as const,
    client: {
      id: created.id,
      clientId: created.clientId,
      name: created.name,
      scopes: validScopes,
      status: created.status,
      createdAt: created.createdAt.toISOString(),
      clientSecretOnce: plainSecret,
    },
  };
}

export async function updatePartnerClient(input: {
  id: string;
  partnerId: string;
  actorUserId: string;
  status?: "ACTIVE" | "REVOKED";
  scopes?: string[];
  rotateSecret?: boolean;
}) {
  const existing = await prisma.apiClient.findFirst({
    where: { id: input.id, partnerId: input.partnerId },
  });
  if (!existing) {
    return { ok: false as const, status: 404, message: "API client not found." };
  }

  let rotatedSecret: string | undefined;
  const updateData: { status?: "ACTIVE" | "REVOKED"; scopesJson?: string; secretHash?: string } = {};

  if (input.status) updateData.status = input.status;
  if (input.scopes) {
    const valid = Array.from(new Set(input.scopes.filter((s) => isKnownScope(s))));
    if (valid.length === 0) {
      return { ok: false as const, status: 400, message: "Select at least one valid scope." };
    }
    updateData.scopesJson = JSON.stringify(valid);
  }
  if (input.rotateSecret) {
    rotatedSecret = generateClientSecret();
    updateData.secretHash = await bcrypt.hash(rotatedSecret, 10);
  }

  const updated = await prisma.apiClient.update({
    where: { id: existing.id },
    data: updateData,
  });

  await auditSink.record({
    correlationId: randomUUID(),
    partnerId: input.partnerId,
    actorType: "user",
    actorId: input.actorUserId,
    action: input.rotateSecret ? "client.rotated" : input.status === "REVOKED" ? "client.revoked" : "client.updated",
    endpoint: `/api/portal/credentials/${existing.id}`,
    outcome: updated.status,
    statusCode: 200,
    latencyMs: 0,
    metadata: { clientId: updated.clientId },
  });

  return {
    ok: true as const,
    client: {
      id: updated.id,
      clientId: updated.clientId,
      name: updated.name,
      scopes: parseStoredScopes(updated.scopesJson),
      status: updated.status,
      ...(rotatedSecret ? { clientSecretOnce: rotatedSecret } : {}),
    },
  };
}
