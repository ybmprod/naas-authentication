import { randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "../adapters/PrismaClient";
import { intersectScopes, parseStoredScopes } from "../domain/PartnerScopes";
import { resolveMsisdnIdentifier } from "../domain/Msisdn";

const OAUTH_TOKEN_TTL_SECONDS = 900;

export interface AccessTokenClaims {
  clientId: string;
  partnerId: string;
  scopes: string[];
  subHash?: string;
  environment: "sandbox" | "live";
}

function getOAuthKey(): Uint8Array {
  const secret = process.env.OAUTH_JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("OAUTH_JWT_SECRET must be set to a strong secret (>= 32 chars).");
  }
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(claims: AccessTokenClaims): Promise<string> {
  return new SignJWT({
    partnerId: claims.partnerId,
    scope: claims.scopes.join(" "),
    ...(claims.subHash ? { sub_hash: claims.subHash } : {}),
    env: claims.environment,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("opengate-naas")
    .setSubject(claims.clientId)
    .setIssuedAt()
    .setExpirationTime(`${OAUTH_TOKEN_TTL_SECONDS}s`)
    .sign(getOAuthKey());
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims | null> {
  try {
    const { payload } = await jwtVerify(token, getOAuthKey(), {
      algorithms: ["HS256"],
      issuer: "opengate-naas",
    });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.partnerId !== "string" ||
      typeof payload.scope !== "string"
    ) {
      return null;
    }
    const scopes = payload.scope.split(/\s+/).filter(Boolean);
    return {
      clientId: payload.sub,
      partnerId: payload.partnerId,
      scopes,
      subHash: typeof payload.sub_hash === "string" ? payload.sub_hash : undefined,
      environment: payload.env === "live" ? "live" : "sandbox",
    };
  } catch {
    return null;
  }
}

export async function verifyClientCredentials(clientId: string, clientSecret: string) {
  const client = await prisma.apiClient.findUnique({
    where: { clientId },
    include: { partner: true },
  });
  if (!client || client.status !== "ACTIVE" || client.partner.status !== "ACTIVE") {
    return null;
  }
  const ok = await bcrypt.compare(clientSecret, client.secretHash);
  if (!ok) return null;
  return client;
}

export async function initiateCibaRequest(input: {
  clientId: string;
  clientSecret: string;
  loginHint: string;
  scope: string;
}) {
  const client = await verifyClientCredentials(input.clientId, input.clientSecret);
  if (!client) {
    return { ok: false as const, error: "Invalid or inactive client credentials." };
  }
  const resolved = resolveMsisdnIdentifier({ phoneNumber: input.loginHint });
  if (!resolved) {
    return { ok: false as const, error: "login_hint must be a valid E.164 phone number." };
  }

  const assigned = parseStoredScopes(client.scopesJson);
  const granted = intersectScopes(assigned, input.scope);
  if (granted.length === 0) {
    return { ok: false as const, error: "Requested scope is not authorized for this client." };
  }

  const authReqId = `ciba_${randomBytes(18).toString("hex")}`;
  const expiresIn = 120;
  await prisma.cibaRequest.create({
    data: {
      authReqId,
      clientId: client.clientId,
      msisdnHash: resolved.msisdnHash,
      scope: granted.join(" "),
      expiresAt: new Date(Date.now() + expiresIn * 1000),
    },
  });

  return { ok: true as const, auth_req_id: authReqId, expires_in: expiresIn, interval: 2 };
}

export async function issueOAuthToken(input: {
  grantType: "client_credentials" | "urn:openid:params:grant-type:ciba";
  clientId: string;
  clientSecret: string;
  scope?: string;
  authReqId?: string;
}) {
  const client = await verifyClientCredentials(input.clientId, input.clientSecret);
  if (!client) {
    return { ok: false as const, status: 401, code: "UNAUTHENTICATED", message: "Invalid or suspended client credentials." };
  }

  const assigned = parseStoredScopes(client.scopesJson);
  let grantedScopes = intersectScopes(assigned, input.scope);
  let subHash: string | undefined;

  if (input.grantType === "urn:openid:params:grant-type:ciba") {
    if (!input.authReqId) {
      return { ok: false as const, status: 400, code: "INVALID_REQUEST", message: "auth_req_id is required for CIBA grant." };
    }
    const req = await prisma.cibaRequest.findUnique({ where: { authReqId: input.authReqId } });
    if (!req || req.clientId !== client.clientId || req.consumed || req.expiresAt.getTime() < Date.now()) {
      return { ok: false as const, status: 401, code: "INVALID_GRANT", message: "CIBA auth_req_id is invalid or expired." };
    }
    await prisma.cibaRequest.update({ where: { id: req.id }, data: { consumed: true } });
    grantedScopes = intersectScopes(assigned, req.scope);
    subHash = req.msisdnHash;
  }

  if (grantedScopes.length === 0) {
    return { ok: false as const, status: 403, code: "INVALID_SCOPE", message: "No authorized scopes match this request." };
  }

  await prisma.apiClient.update({
    where: { id: client.id },
    data: { lastUsedAt: new Date() },
  });

  const accessToken = await signAccessToken({
    clientId: client.clientId,
    partnerId: client.partnerId,
    scopes: grantedScopes,
    subHash,
    environment: process.env.NETWORK_ADAPTER_MODE === "live" ? "live" : "sandbox",
  });

  return {
    ok: true as const,
    token: {
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: OAUTH_TOKEN_TTL_SECONDS,
      scope: grantedScopes.join(" "),
    },
  };
}
