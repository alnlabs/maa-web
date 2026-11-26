"use client";

type SupportAccess = {
  reason: string;
  ends_at: string;
};

/** Visible to society admins while MAA support has an open session. */
export function SupportAccessBanner({ support }: { support: SupportAccess }) {
  const ends = new Date(support.ends_at);
  return (
    <div
      role="status"
      style={{
        background: "rgba(217, 119, 6, 0.14)",
        borderBottom: "1px solid rgba(217, 119, 6, 0.35)",
        padding: "10px 16px",
        fontSize: 13,
        fontWeight: 600,
        color: "var(--ink)",
      }}
    >
      MAA support is viewing this society
      <span style={{ fontWeight: 500, color: "var(--ink-muted)" }}>
        {" "}
        · {support.reason} · until {ends.toLocaleString("en-IN")}
      </span>
    </div>
  );
}
