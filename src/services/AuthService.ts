import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../adapters/PrismaClient";
import { auditSink } from "../adapters/AuditRepository";
import { CURRENT_TERMS_VERSION, type SessionPayload } from "../lib/SessionCookie";

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "partner"}-${randomUUID().slice(0, 6)}`;
}

export async function loginUser(email: string, password: string): Promise<SessionPayload | null> {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: normalized } });
  if (!user) return null;

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  await auditSink.record({
    correlationId: randomUUID(),
    partnerId: user.partnerId,
    actorType: "user",
    actorId: user.id,
    action: "auth.login",
    endpoint: "/api/auth/login",
    outcome: "Authenticated",
    statusCode: 200,
    latencyMs: 0,
  });

  return {
    userId: user.id,
    partnerId: user.partnerId,
    role: user.role,
    email: user.email,
    fullName: user.fullName,
  };
}

export async function registerPartnerUser(input: {
  fullName: string;
  organizationName: string;
  sector: string;
  email: string;
  password: string;
}) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    return { ok: false as const, message: "An account with this email already exists." };
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const partner = await prisma.partner.create({
    data: {
      name: input.organizationName,
      slug: toSlug(input.organizationName),
      sector: input.sector,
      status: "ACTIVE",
      rateLimitPm: 120,
      users: {
        create: {
          email: normalizedEmail,
          passwordHash,
          fullName: input.fullName,
          role: "PARTNER",
          termsAcceptedAt: new Date(),
          termsVersion: CURRENT_TERMS_VERSION,
        },
      },
    },
    include: { users: true },
  });

  const user = partner.users[0];
  await auditSink.record({
    correlationId: randomUUID(),
    partnerId: partner.id,
    actorType: "user",
    actorId: user.id,
    action: "auth.register",
    endpoint: "/api/auth/register",
    outcome: "Registered",
    statusCode: 201,
    latencyMs: 0,
  });

  return {
    ok: true as const,
    session: {
      userId: user.id,
      partnerId: partner.id,
      role: user.role,
      email: user.email,
      fullName: user.fullName,
    } satisfies SessionPayload,
  };
}
