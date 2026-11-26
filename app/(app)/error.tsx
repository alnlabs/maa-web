"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { LABEL_DEFAULTS } from "@society/contract";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      style={{
        maxWidth: 480,
        margin: "48px auto",
        padding: 24,
        display: "grid",
        gap: 12,
        textAlign: "center",
      }}
    >
      <h1 style={{ margin: 0, fontSize: 22 }}>{LABEL_DEFAULTS.error_server}</h1>
      {error.digest ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--ink-faint)" }}>
          Reference: {error.digest}
        </p>
      ) : null}
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
