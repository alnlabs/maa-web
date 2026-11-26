import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Icon } from "@/components/ui/Icon";

/** Inline back control for page headers — sits in the title row, not its own strip. */
export function BackLink({
  href,
  label,
  className,
}: {
  href: string;
  label: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={`Back to ${label}`}
      title={label}
      className={className}
      style={{
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 44,
        height: 44,
        borderRadius: 12,
        border: "1px solid var(--line)",
        background: "var(--paper-raised)",
        color: "var(--ink-muted)",
        textDecoration: "none",
      }}
    >
      <Icon icon={ArrowLeft} size="sm" />
    </Link>
  );
}
