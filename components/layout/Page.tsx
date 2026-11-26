import type { CSSProperties, ReactNode } from "react";

/** Shared layout kit — fills the shell content column; no phone-width squeeze on desktop. */
export function Page({
  children,
  width = "default",
}: {
  children: ReactNode;
  width?: "default" | "narrow" | "wide";
}) {
  const className =
    width === "narrow" ? "page page-narrow" : width === "wide" ? "page page-wide" : "page";
  return <div className={className}>{children}</div>;
}

export function Section({
  title,
  children,
  style,
}: {
  title?: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <section style={{ display: "grid", gap: 12, ...style }}>
      {title ? <h2 style={{ margin: 0, fontSize: "1.125rem" }}>{title}</h2> : null}
      {children}
    </section>
  );
}

export function Stack({
  children,
  gap = 12,
}: {
  children: ReactNode;
  gap?: 4 | 8 | 12 | 16 | 24 | 32 | 48;
}) {
  return <div style={{ display: "grid", gap }}>{children}</div>;
}
