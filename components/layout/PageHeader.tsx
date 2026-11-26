import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import { BackLink } from "@/components/ui/BackLink";
import { Icon, IconBadge } from "@/components/ui/Icon";

export type Crumb = {
  label: string;
  href?: string;
};

/** Compact sub-page header: back + breadcrumb eyebrow + title in one row. */
export function PageHeader({
  crumbs,
  title,
  lead,
  icon,
  actions,
  backHref,
  backLabel,
}: {
  crumbs?: Crumb[];
  title: string;
  lead?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  /** Override back target; defaults to first crumb with href. */
  backHref?: string;
  backLabel?: string;
}) {
  const parent = crumbs?.find((c) => c.href);
  const resolvedBackHref = backHref ?? parent?.href;
  const resolvedBackLabel = backLabel ?? parent?.label ?? "Back";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        flexWrap: "wrap",
        marginBottom: 4,
      }}
    >
      {resolvedBackHref ? (
        <BackLink href={resolvedBackHref} label={resolvedBackLabel} />
      ) : null}
      {icon ? <IconBadge icon={icon} size={48} /> : null}
      <div style={{ flex: "1 1 160px", minWidth: 0 }}>
        {crumbs && crumbs.length > 0 ? (
          <nav
            aria-label="Breadcrumb"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 4,
              margin: "0 0 2px",
              fontSize: 12,
              fontWeight: 600,
              lineHeight: 1.2,
              color: "var(--ink-faint)",
            }}
          >
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;
              return (
                <span
                  key={`${crumb.label}-${index}`}
                  style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  {index > 0 ? (
                    <Icon icon={ChevronRight} size={12} style={{ opacity: 0.7 }} />
                  ) : null}
                  {crumb.href && !last ? (
                    <Link
                      href={crumb.href}
                      style={{ color: "var(--ink-muted)", textDecoration: "none" }}
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      style={{ color: last ? "var(--ink-muted)" : undefined }}
                      aria-current={last ? "page" : undefined}
                    >
                      {crumb.label}
                    </span>
                  )}
                </span>
              );
            })}
          </nav>
        ) : null}
        <h1 className="page-title" style={{ margin: 0 }}>
          {title}
        </h1>
        {lead ? (
          <p className="page-lead" style={{ margin: "4px 0 0" }}>
            {lead}
          </p>
        ) : null}
      </div>
      {actions ? <div style={{ flexShrink: 0 }}>{actions}</div> : null}
    </div>
  );
}
