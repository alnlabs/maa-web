import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "./Button";
import { IconBadge } from "./Icon";

export function ErrorState({
  message = "Couldn’t load. Try again",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      style={{
        display: "grid",
        gap: 12,
        justifyItems: "center",
        textAlign: "center",
        padding: "48px 24px",
      }}
    >
      <IconBadge icon={AlertTriangle} tone="danger" size={56} />
      <p style={{ margin: 0, color: "var(--danger)", fontWeight: 600 }}>{message}</p>
      {onRetry ? (
        <Button type="button" variant="secondary" icon={RefreshCw} onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
