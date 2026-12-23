import { BRAND } from "@/lib/brand";

/** Leaf with a check mark: environmental and social, approved. */
export function LogoMark({ size = 32, light = false }: { size?: number; light?: boolean }) {
  const bg = light ? "#f6f1e6" : "#12301f";
  const leaf = light ? "#1d4a32" : "#8fb894";
  const check = light ? "#f6f1e6" : "#12301f";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill={bg} />
      <path d="M14 46c0-17 12-29 36-32 0 23-12 36-30 36-2.5 0-4.5-1.5-6-4z" fill={leaf} />
      <path d="M22 34l7 7 13-15" fill="none" stroke={check} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ light = false, size = 32 }: { light?: boolean; size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <LogoMark size={size} light={light} />
      <span style={{ fontFamily: "var(--font-head)", fontWeight: 700, fontSize: size * 0.62, letterSpacing: "-0.01em", color: light ? "#f6f1e6" : "var(--green-d)" }}>{BRAND}</span>
    </span>
  );
}
