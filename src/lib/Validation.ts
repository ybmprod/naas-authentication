import { z } from "zod";
import { MAX_MAX_AGE_HOURS, MIN_MAX_AGE_HOURS } from "../domain/SimSwap";

export const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  organizationName: z.string().trim().min(2).max(120),
  sector: z.enum(["Banking", "Fintech", "Insurance", "Lending", "Telecom Operator", "Other"]).default("Fintech"),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  termsAccepted: z.literal(true, {
    error: "You must accept the Terms Of Service, EULA, and Privacy Policy.",
  }),
});

export const numberVerificationSchema = z
  .object({
    phoneNumber: z.string().trim().min(8).max(24).optional(),
    hashedPhoneNumber: z.string().trim().length(64).optional(),
  })
  .refine((v) => Boolean(v.phoneNumber || v.hashedPhoneNumber), {
    message: "Provide either phoneNumber (E.164) or hashedPhoneNumber (SHA-256 hex).",
  });

export const simSwapCheckSchema = z.object({
  phoneNumber: z.string().trim().min(8).max(24),
  maxAge: z.number().int().min(MIN_MAX_AGE_HOURS).max(MAX_MAX_AGE_HOURS).optional().default(240),
});

export const simSwapRetrieveDateSchema = z.object({
  phoneNumber: z.string().trim().min(8).max(24),
});

export const numberRecyclingSchema = z.object({
  phoneNumber: z.string().trim().min(8).max(24),
  referenceDate: z.string().trim().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: "referenceDate must be a valid ISO date string.",
  }),
});

export const kycTenureSchema = z.object({
  phoneNumber: z.string().trim().min(8).max(24),
  tenureDate: z.string().trim().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: "tenureDate must be a valid ISO date string.",
  }),
});

export const createClientSchema = z.object({
  name: z.string().trim().min(2).max(80),
  scopes: z.array(z.string().trim().min(3)).min(1).max(10),
});

export const updateClientSchema = z.object({
  status: z.enum(["ACTIVE", "REVOKED"]).optional(),
  scopes: z.array(z.string().trim().min(3)).min(1).max(10).optional(),
  rotateSecret: z.boolean().optional(),
});

export const oauthTokenSchema = z.object({
  grant_type: z.enum(["client_credentials", "urn:openid:params:grant-type:ciba"]),
  client_id: z.string().trim().min(4).max(120),
  client_secret: z.string().min(4).max(200),
  scope: z.string().trim().max(500).optional(),
  auth_req_id: z.string().trim().min(8).max(128).optional(),
});

export const bcAuthorizeSchema = z.object({
  client_id: z.string().trim().min(4).max(120),
  client_secret: z.string().min(4).max(200),
  login_hint: z.string().trim().min(8).max(40),
  scope: z.string().trim().min(3).max(500),
});

export const sandboxExecuteSchema = z.object({
  endpoint: z.enum([
    "/number-verification/v2/verify",
    "/sim-swap/v2/check",
    "/sim-swap/v2/retrieve-date",
    "/number-recycling/v1/check",
    "/kyc-tenure/v1/check",
  ]),
  phoneNumber: z.string().trim().min(8).max(24),
  useHashedInput: z.boolean().optional().default(false),
  maxAge: z.number().int().min(MIN_MAX_AGE_HOURS).max(MAX_MAX_AGE_HOURS).optional().default(48),
  referenceDate: z.string().trim().optional(),
  tenureDate: z.string().trim().optional(),
});

export const updatePartnerStatusSchema = z.object({
  partnerId: z.string().trim().min(4).max(64),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});
