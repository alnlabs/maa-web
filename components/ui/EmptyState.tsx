import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import { Button } from "./Button";
import { IconBadge } from "./Icon";

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
  icon = Inbox,
  actionIcon,
}: {
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: LucideIcon;
  actionIcon?: LucideIcon;
}) {
  return (
    <div
      style={{
        display: "grid",
        gap: 12,
        justifyItems: "center",
        textAlign: "center",
        padding: "48px 24px",
      }}
    >
      <IconBadge icon={icon} size={64} />
      <h2 style={{ margin: 0, fontSize: 20 }}>{title}</h2>
      {body ? <p style={{ margin: 0, color: "var(--ink-muted)", maxWidth: 360 }}>{body}</p> : null}
      {actionLabel && onAction ? (
        <Button type="button" icon={actionIcon} onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyStateSlot({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
