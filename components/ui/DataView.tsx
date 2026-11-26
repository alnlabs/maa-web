import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { Skeleton } from "./Skeleton";

type State = "loading" | "empty" | "error" | "success";

/** Every data screen must pass through four states. */
export function DataView({
  state,
  children,
  emptyTitle,
  emptyBody,
  emptyActionLabel,
  onEmptyAction,
  emptyIcon,
  emptyActionIcon,
  errorMessage,
  onRetry,
}: {
  state: State;
  children: ReactNode;
  emptyTitle: string;
  emptyBody?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  emptyIcon?: LucideIcon;
  emptyActionIcon?: LucideIcon;
  errorMessage?: string;
  onRetry?: () => void;
}) {
  if (state === "loading") {
    return (
      <div style={{ display: "grid", gap: 12, padding: 16 }}>
        <Skeleton height={28} width="40%" />
        <Skeleton height={72} />
        <Skeleton height={72} />
      </div>
    );
  }
  if (state === "error") {
    return <ErrorState message={errorMessage} onRetry={onRetry} />;
  }
  if (state === "empty") {
    return (
      <EmptyState
        title={emptyTitle}
        body={emptyBody}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
        icon={emptyIcon}
        actionIcon={emptyActionIcon}
      />
    );
  }
  return <>{children}</>;
}
