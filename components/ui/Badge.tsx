import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "./Icon";

export function Badge({
  children,
  tone = "neutral",
  icon,
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger";
  icon?: LucideIcon;
}) {
  const bg =
    tone === "success"
      ? "rgba(5,150,105,0.12)"
      : tone === "warning"
        ? "rgba(217,119,6,0.12)"
        : tone === "danger"
          ? "rgba(220,38,38,0.12)"
          : "rgba(15,23,42,0.06)";
  const color =
    tone === "success"
      ? "var(--success)"
      : tone === "warning"
        ? "var(--warning)"
        : tone === "danger"
          ? "var(--danger)"
          : "var(--ink-muted)";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        minHeight: 24,
        padding: "0 10px",
        borderRadius: 9999,
        background: bg,
        color,
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      {icon ? <Icon icon={icon} size={13} /> : null}
      {children}
    </span>
  );
}
