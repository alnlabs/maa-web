import type { CSSProperties, ReactNode } from "react";

export function Card({
  children,
  style,
  className,
}: {
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        width: "100%",
        background: "var(--paper-raised)",
        borderRadius: "var(--radius-lg)",
        border: "1px solid var(--line)",
        boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)",
        padding: 20,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
