export type RiskDecision = "Allow" | "StepUp" | "Deny";

export interface SubscriberRecord {
  id: string;
  label: string;
  scenarioNote: string;
  msisdnHash: string;
  msisdnMasked: string;
  networkSessionMatch: boolean;
  lastSimSwapAt: Date | null;
  recycledAt: Date | null;
  activatedAt: Date;
  contractActive: boolean;
  hasStkApplet: boolean;
}

export interface SubscriberDirectory {
  findByMsisdnHash(msisdnHash: string): Promise<SubscriberRecord | null>;
  listSandboxProfiles(): Promise<SubscriberRecord[]>;
}

export interface AuditEntryInput {
  correlationId: string;
  partnerId: string | null;
  actorType: "client" | "user" | "system";
  actorId: string;
  action: string;
  endpoint: string;
  msisdnHash?: string | null;
  msisdnMasked?: string | null;
  outcome: string;
  statusCode: number;
  riskScore?: number | null;
  decision?: RiskDecision | null;
  latencyMs: number;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface AuditSink {
  record(entry: AuditEntryInput): Promise<void>;
}

export interface FraudSignalEvent {
  eventType: string;
  partnerId: string | null;
  msisdnHash: string;
  riskScore: number;
  decision: RiskDecision;
  payload: Record<string, string | number | boolean | null>;
}

export interface EventEmitterPort {
  emit(event: FraudSignalEvent): Promise<void>;
}

export interface UsageMeterPort {
  record(partnerId: string, clientId: string, endpoint: string, billable?: boolean): Promise<void>;
}
