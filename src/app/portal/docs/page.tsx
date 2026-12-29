import { DocsBrowser } from "@/components/DocsBrowser";

export default function DocsPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">Api Documentation</h1>
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Contract reference synced with <code className="font-mono text-xs">docs/OpenApi.yaml</code> (OpenAPI 3.1).
        </p>
      </div>
      <DocsBrowser />
    </div>
  );
}
