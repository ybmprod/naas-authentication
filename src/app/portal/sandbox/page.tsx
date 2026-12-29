import { ApiPlayground } from "@/components/ApiPlayground";

export default function SandboxPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">Interactive Sandbox</h1>
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Test silent authentication, SIM swap, recycling, and KYC tenure signals against synthetic HLR/HSS profiles.
        </p>
      </div>
      <ApiPlayground />
    </div>
  );
}
