import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma";

const prisma = new PrismaClient();

const TERMS_VERSION = "2026-12-v1";

function hashMsisdn(msisdn: string): string {
  return createHash("sha256").update(msisdn.trim()).digest("hex");
}

function maskMsisdn(msisdn: string): string {
  if (msisdn.length < 7) return "***";
  return `${msisdn.slice(0, 6)}****${msisdn.slice(-3)}`;
}

async function seedSubscribers() {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000);
  const daysAgo = (d: number) => new Date(now - d * 86400_000);

  const fixtures = [
    {
      msisdn: "+263771234101",
      label: "Verified Low-Risk Account",
      scenarioNote: "Active network session matches, no recent SIM swap, 4-year tenure, STK applet provisioned.",
      networkSessionMatch: true,
      lastSimSwapAt: daysAgo(420),
      recycledAt: null,
      activatedAt: daysAgo(1480),
      contractActive: true,
      hasStkApplet: true,
    },
    {
      msisdn: "+263771234102",
      label: "Recent SIM Swap (18 Hours Ago)",
      scenarioNote: "Triggers SIM Swap true for 24/48/72h windows; high fraud risk.",
      networkSessionMatch: true,
      lastSimSwapAt: hoursAgo(18),
      recycledAt: null,
      activatedAt: daysAgo(900),
      contractActive: true,
      hasStkApplet: false,
    },
    {
      msisdn: "+263771234103",
      label: "Session Mismatch (Interception Risk)",
      scenarioNote: "Network session does not match submitted phone number.",
      networkSessionMatch: false,
      lastSimSwapAt: daysAgo(120),
      recycledAt: null,
      activatedAt: daysAgo(620),
      contractActive: true,
      hasStkApplet: false,
    },
    {
      msisdn: "+263771234104",
      label: "Recycled Prepaid Number",
      scenarioNote: "Reassigned 35 days ago; fails number-recycling check for older reference dates.",
      networkSessionMatch: true,
      lastSimSwapAt: daysAgo(35),
      recycledAt: daysAgo(35),
      activatedAt: daysAgo(35),
      contractActive: true,
      hasStkApplet: false,
    },
    {
      msisdn: "+263771234105",
      label: "New Low-Tenure SIM (14 Days)",
      scenarioNote: "Active subscriber under 1 month old; recommended StepUp on high-value transfers.",
      networkSessionMatch: true,
      lastSimSwapAt: null,
      recycledAt: null,
      activatedAt: daysAgo(14),
      contractActive: true,
      hasStkApplet: false,
    },
  ];

  for (const item of fixtures) {
    const msisdnHash = hashMsisdn(item.msisdn);
    await prisma.mockSubscriber.upsert({
      where: { msisdnHash },
      update: {
        label: item.label,
        scenarioNote: item.scenarioNote,
        msisdnMasked: maskMsisdn(item.msisdn),
        networkSessionMatch: item.networkSessionMatch,
        lastSimSwapAt: item.lastSimSwapAt,
        recycledAt: item.recycledAt,
        activatedAt: item.activatedAt,
        contractActive: item.contractActive,
        hasStkApplet: item.hasStkApplet,
      },
      create: {
        label: item.label,
        scenarioNote: item.scenarioNote,
        msisdnHash,
        msisdnMasked: maskMsisdn(item.msisdn),
        networkSessionMatch: item.networkSessionMatch,
        lastSimSwapAt: item.lastSimSwapAt,
        recycledAt: item.recycledAt,
        activatedAt: item.activatedAt,
        contractActive: item.contractActive,
        hasStkApplet: item.hasStkApplet,
      },
    });
  }
}

async function main() {
  const operatorPartner = await prisma.partner.upsert({
    where: { slug: "opengate-operator" },
    update: {},
    create: {
      name: "OpenGate Operator Operations",
      slug: "opengate-operator",
      sector: "Telecom Operator",
      status: "ACTIVE",
      rateLimitPm: 600,
    },
  });

  const bankPartner = await prisma.partner.upsert({
    where: { slug: "zambezi-digital-bank" },
    update: {},
    create: {
      name: "Zambezi Digital Bank (Sandbox)",
      slug: "zambezi-digital-bank",
      sector: "Banking",
      status: "ACTIVE",
      rateLimitPm: 180,
    },
  });

  const adminHash = await bcrypt.hash("AdminPass!2026", 10);
  const partnerHash = await bcrypt.hash("BankDemo!2026", 10);

  await prisma.user.upsert({
    where: { email: "admin@opengate.local" },
    update: {},
    create: {
      email: "admin@opengate.local",
      passwordHash: adminHash,
      fullName: "Tendai Moyo",
      role: "ADMIN",
      partnerId: operatorPartner.id,
      termsAcceptedAt: new Date(),
      termsVersion: TERMS_VERSION,
    },
  });

  await prisma.user.upsert({
    where: { email: "developer@zambezibank.local" },
    update: {},
    create: {
      email: "developer@zambezibank.local",
      passwordHash: partnerHash,
      fullName: "Rudo Chikwanda",
      role: "PARTNER",
      partnerId: bankPartner.id,
      termsAcceptedAt: new Date(),
      termsVersion: TERMS_VERSION,
    },
  });

  const demoSecretHash = await bcrypt.hash("zdb_sandbox_secret_2026", 10);
  await prisma.apiClient.upsert({
    where: { clientId: "zdb_sandbox_client_01" },
    update: {},
    create: {
      clientId: "zdb_sandbox_client_01",
      secretHash: demoSecretHash,
      name: "Retail Mobile Banking (Sandbox)",
      scopesJson: JSON.stringify([
        "number-verification:verify:read",
        "sim-swap:check",
        "sim-swap:retrieve-date",
        "number-recycling:check",
        "kyc-tenure:check",
      ]),
      status: "ACTIVE",
      partnerId: bankPartner.id,
    },
  });

  await seedSubscribers();

  const existingLogs = await prisma.auditLog.count();
  if (existingLogs === 0) {
    const sampleHash = hashMsisdn("+263771234101");
    const swapHash = hashMsisdn("+263771234102");
    await prisma.auditLog.createMany({
      data: [
        {
          correlationId: "seed-corr-001",
          partnerId: bankPartner.id,
          actorType: "client",
          actorId: "zdb_sandbox_client_01",
          action: "number-verification.verify",
          endpoint: "/number-verification/v2/verify",
          msisdnHash: sampleHash,
          msisdnMasked: maskMsisdn("+263771234101"),
          outcome: "Verified",
          statusCode: 200,
          riskScore: 10,
          decision: "Allow",
          latencyMs: 14,
          environment: "sandbox",
        },
        {
          correlationId: "seed-corr-002",
          partnerId: bankPartner.id,
          actorType: "client",
          actorId: "zdb_sandbox_client_01",
          action: "sim-swap.check",
          endpoint: "/sim-swap/v2/check",
          msisdnHash: swapHash,
          msisdnMasked: maskMsisdn("+263771234102"),
          outcome: "Swapped",
          statusCode: 200,
          riskScore: 86,
          decision: "Deny",
          latencyMs: 19,
          environment: "sandbox",
        },
      ],
    });
    await prisma.usageEvent.createMany({
      data: [
        { partnerId: bankPartner.id, clientId: "zdb_sandbox_client_01", endpoint: "/number-verification/v2/verify", units: 1, billable: true },
        { partnerId: bankPartner.id, clientId: "zdb_sandbox_client_01", endpoint: "/sim-swap/v2/check", units: 1, billable: true },
      ],
    });
    await prisma.fraudSignalOutbox.create({
      data: {
        eventType: "naas.sim_swap.detected",
        partnerId: bankPartner.id,
        msisdnHash: swapHash,
        riskScore: 86,
        decision: "Deny",
        payloadJson: JSON.stringify({
          source: "opengate-sandbox",
          endpoint: "/sim-swap/v2/check",
          swapped: true,
          riskScore: 86,
          decision: "Deny",
        }),
        status: "QUEUED",
      },
    });
  }

  console.log("Seed completed cleanly.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
