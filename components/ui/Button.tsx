import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "./Icon";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const styles: Record<Variant, CSSProperties> = {
  primary: {
    background: "var(--brand)",
    color: "#fff",
    border: "none",
  },
  secondary: {
    background: "var(--paper-raised)",
    color: "var(--ink)",
    border: "1px solid var(--line)",
  },
  danger: {
    background: "var(--danger)",
    color: "#fff",
    border: "none",
  },
  ghost: {
    background: "transparent",
    color: "var(--ink-muted)",
    border: "1px solid transparent",
  },
};

export function Button({
  children,
  variant = "primary",
  icon,
  iconRight,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: Variant;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
}) {
  return (
    <button
      {...props}
      style={{
        minHeight: 44,
        minWidth: 44,
        padding: "0 16px",
        borderRadius: 9999,
        fontWeight: 600,
        cursor: props.disabled ? "not-allowed" : "pointer",
        opacity: props.disabled ? 0.55 : 1,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        ...styles[variant],
        ...props.style,
      }}
    >
      {icon ? <Icon icon={icon} size="sm" /> : null}
      {children}
      {iconRight ? <Icon icon={iconRight} size="sm" /> : null}
    </button>
  );
}
