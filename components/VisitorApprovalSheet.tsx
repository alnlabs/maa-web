"use client";

import { useEffect, useState } from "react";
import { Check, Phone, X } from "lucide-react";
import { LABEL_DEFAULTS } from "@society/contract";
import { Button } from "@/components/ui/Button";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type { PendingVisitor } from "@/lib/homeSummary";

export function VisitorApprovalSheet({
  tenantId,
  visitor,
  onDone,
}: {
  tenantId: string;
  visitor: PendingVisitor;
  onDone: (decision: "approve" | "deny" | "dismiss") => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  async function decide(decision: "approve" | "deny") {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("decide_visitor_v1", {
        p_tenant_id: tenantId,
        p_visitor_id: visitor.id,
        p_decision: decision,
        p_deny_reason: null,
      });
      if (error) throw error;
      onDone(decision);
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Approve visitor"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        background: "rgba(15, 23, 42, 0.55)",
        display: "grid",
        placeItems: "end center",
        padding: 12,
      }}
    >
      <div
        style={{
          width: "min(560px, 100%)",
          maxHeight: "92vh",
          overflow: "auto",
          background: "var(--paper, #fff)",
          borderRadius: 20,
          padding: "24px 20px 20px",
          boxShadow: "0 20px 50px rgba(15,23,42,0.25)",
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "var(--brand-strong)",
          }}
        >
          Visitor waiting
        </p>
        <h2 style={{ margin: "10px 0 0", fontSize: "clamp(1.6rem, 4vw, 2rem)", lineHeight: 1.15 }}>
          {visitor.name}
        </h2>
        <p style={{ margin: "10px 0 0", color: "var(--ink-muted)", fontSize: 16 }}>
          {[
            visitor.flat_number ? `Flat ${visitor.flat_number}` : null,
            visitor.purpose,
            visitor.phone,
          ]
            .filter(Boolean)
            .join(" · ") || "At the gate"}
        </p>
        <p style={{ margin: "8px 0 0", fontSize: 13, color: "var(--ink-faint)" }}>
          Arrived {new Date(visitor.created_at).toLocaleString("en-IN")}
        </p>

        {message ? (
          <p style={{ margin: "16px 0 0", color: "var(--danger)", fontSize: 14 }}>{message}</p>
        ) : null}

        <div style={{ display: "grid", gap: 12, marginTop: 28 }}>
          <Button
            type="button"
            icon={Check}
            disabled={busy}
            onClick={() => void decide("approve")}
            style={{ minHeight: 56, fontSize: 17 }}
          >
            {LABEL_DEFAULTS.action_approve}
          </Button>
          <Button
            type="button"
            variant="danger"
            icon={X}
            disabled={busy}
            onClick={() => void decide("deny")}
            style={{ minHeight: 56, fontSize: 17 }}
          >
            {LABEL_DEFAULTS.action_deny}
          </Button>
          {visitor.phone ? (
            <a href={`tel:${visitor.phone}`} style={{ textDecoration: "none" }}>
              <Button type="button" variant="secondary" icon={Phone} style={{ width: "100%", minHeight: 52 }}>
                Ask guard to call me
              </Button>
            </a>
          ) : null}
          <Button type="button" variant="ghost" disabled={busy} onClick={() => onDone("dismiss")}>
            Decide later
          </Button>
        </div>
      </div>
    </div>
  );
}
