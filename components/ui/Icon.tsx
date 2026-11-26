import type { LucideIcon, LucideProps } from "lucide-react";

const SIZES = {
  sm: 16,
  md: 18,
  lg: 22,
  xl: 28,
} as const;

export type IconSize = keyof typeof SIZES;

/** Consistent Lucide sizing/stroke for the app. */
export function Icon({
  icon: Lucide,
  size = "md",
  strokeWidth = 2,
  ...props
}: {
  icon: LucideIcon;
  size?: IconSize | number;
} & Omit<LucideProps, "ref" | "size">) {
  const px = typeof size === "number" ? size : SIZES[size];
  return (
    <Lucide
      size={px}
      strokeWidth={strokeWidth}
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    />
  );
}

export function IconBadge({
  icon,
  tone = "brand",
  size = 40,
}: {
  icon: LucideIcon;
  tone?: "brand" | "neutral" | "warning" | "danger";
  size?: number;
}) {
  const bg =
    tone === "brand"
      ? "rgba(5, 150, 105, 0.12)"
      : tone === "warning"
        ? "rgba(217, 119, 6, 0.12)"
        : tone === "danger"
          ? "rgba(220, 38, 38, 0.12)"
          : "rgba(15, 23, 42, 0.06)";
  const color =
    tone === "brand"
      ? "var(--brand-strong)"
      : tone === "warning"
        ? "var(--warning)"
        : tone === "danger"
          ? "var(--danger)"
          : "var(--ink-muted)";

  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        background: bg,
        color,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <Icon icon={icon} size={Math.round(size * 0.45)} />
    </span>
  );
}
