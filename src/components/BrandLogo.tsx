import Image from "next/image";

export function BrandLogo({
  size = 28,
  alt = "OpenGate NaaS",
  framed = false,
}: {
  size?: number;
  alt?: string;
  framed?: boolean;
}) {
  const image = (
    <Image
      src="/NaasAuthLogo.png"
      alt={alt}
      width={size}
      height={size}
      priority
      className="brand-logo-img shrink-0 object-contain select-none"
    />
  );

  if (!framed) return image;

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md border p-0.5"
      style={{
        background: "#ffffff",
        borderColor: "var(--color-border-strong)",
        width: size + 6,
        height: size + 6,
      }}
    >
      {image}
    </span>
  );
}
