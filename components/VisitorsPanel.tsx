"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import {
  Check,
  Copy,
  RefreshCw,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { LABEL_DEFAULTS } from "@society/contract";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataView } from "@/components/ui/DataView";
import { Icon, IconBadge } from "@/components/ui/Icon";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import { type VisitorRow, visitorStatusLabel } from "@/lib/visitors";

export function VisitorsPanel({
  tenantId,
  flatId,
}: {
  tenantId: string;
  flatId: string | null;
}) {
  const [rows, setRows] = useState<VisitorRow[]>([]);
  const [state, setState] = useState<"loading" | "empty" | "error" | "success">("loading");
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [latestCode, setLatestCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("list_visitors_v1", {
        p_tenant_id: tenantId,
        p_flat_id: flatId,
        p_statuses: null,
        p_limit: 50,
      });
      if (rpcError) throw rpcError;
      const list = Array.isArray(data) ? (data as VisitorRow[]) : [];
      setRows(list);
      setState(list.length ? "success" : "empty");
    } catch (err) {
      setError(errorMessage(mapRpcError(err)));
      setState("error");
    }
  }, [tenantId, flatId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createPass() {
    if (!flatId) {
      setMessage("Join a flat before creating a visitor pass.");
      return;
    }
    if (!name.trim()) {
      setMessage("Enter the visitor's name.");
      return;
    }
    setBusy(true);
    setMessage(null);
    setLatestCode(null);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("create_visitor_pass_v1", {
        p_tenant_id: tenantId,
        p_flat_id: flatId,
        p_name: name.trim(),
        p_phone: phone.trim() || null,
        p_purpose: purpose.trim() || null,
        p_expected_at: null,
      });
      if (rpcError) throw rpcError;
      const row = data as VisitorRow;
      setLatestCode(row.pass_code || null);
      setName("");
      setPhone("");
      setPurpose("");
      await load();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function decide(id: string, decision: "approve" | "deny") {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("decide_visitor_v1", {
        p_tenant_id: tenantId,
        p_visitor_id: id,
        p_decision: decision,
        p_deny_reason: null,
      });
      if (rpcError) throw rpcError;
      await load();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function cancel(id: string) {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("cancel_visitor_v1", {
        p_tenant_id: tenantId,
        p_visitor_id: id,
      });
      if (rpcError) throw rpcError;
      await load();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function regenerate(id: string) {
    setBusy(true);
    setMessage(null);
    setLatestCode(null);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("regenerate_visitor_pass_v1", {
        p_tenant_id: tenantId,
        p_visitor_id: id,
      });
      if (rpcError) throw rpcError;
      const row = data as VisitorRow;
      setLatestCode(row.pass_code || null);
      await load();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function copyCode(code: string) {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {flatId ? (
        <Card style={{ padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <IconBadge icon={UserPlus} size={36} />
            <div>
              <strong style={{ display: "block" }}>{LABEL_DEFAULTS.action_add_visitor}</strong>
              <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                Create a pass to share with your guest.
              </span>
            </div>
          </div>
          <div style={{ display: "grid", gap: 10, maxWidth: 420 }}>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Guest name"
                style={inputStyle}
              />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Phone (optional)
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile"
                style={inputStyle}
              />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Purpose (optional)
              <input
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Delivery, guest, service…"
                style={inputStyle}
              />
            </label>
            <Button type="button" icon={UserPlus} disabled={busy} onClick={() => void createPass()}>
              Create pass
            </Button>
            {message ? (
              <p style={{ margin: 0, color: "var(--danger)", fontSize: 13 }}>{message}</p>
            ) : null}
            {latestCode ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: 12,
                  borderRadius: 10,
                  background: "rgba(5, 150, 105, 0.08)",
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Pass code (shown once)</div>
                  <strong style={{ fontSize: 22, letterSpacing: 2 }}>{latestCode}</strong>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  icon={copied ? Check : Copy}
                  onClick={() => void copyCode(latestCode)}
                >
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            ) : null}
          </div>
        </Card>
      ) : (
        <Card>
          <p style={{ margin: 0 }}>
            Your account is not linked to a flat yet. Ask your admin for an invite, then create visitor
            passes here.
          </p>
        </Card>
      )}

      <DataView
        state={state}
        emptyIcon={Users}
        emptyActionIcon={RefreshCw}
        emptyTitle={LABEL_DEFAULTS.empty_visitors}
        emptyBody="Create a pass when someone is coming to your flat."
        emptyActionLabel="Refresh"
        onEmptyAction={() => void load()}
        errorMessage={error || undefined}
        onRetry={() => void load()}
      >
        <Card style={{ padding: 0, overflow: "hidden" }}>
          {rows.map((row, idx) => (
            <div
              key={row.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                alignItems: "center",
                padding: "12px 14px",
                borderTop: idx === 0 ? "none" : "1px solid var(--line)",
                minHeight: 56,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Icon icon={Users} size="sm" style={{ color: "var(--brand-strong)" }} />
                  <strong style={{ fontSize: 14 }}>{row.name}</strong>
                  <Badge tone={row.status === "pending" ? "warning" : "neutral"}>
                    {visitorStatusLabel(row.status)}
                  </Badge>
                </div>
                <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>
                  {[row.flat_number, row.purpose, row.phone].filter(Boolean).join(" · ") || "—"}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                {row.status === "pending" ? (
                  <>
                    <Button
                      type="button"
                      icon={Check}
                      disabled={busy}
                      onClick={() => void decide(row.id, "approve")}
                    >
                      {LABEL_DEFAULTS.action_approve}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      icon={X}
                      disabled={busy}
                      onClick={() => void decide(row.id, "deny")}
                    >
                      {LABEL_DEFAULTS.action_deny}
                    </Button>
                  </>
                ) : null}
                {row.status === "scheduled" || row.status === "approved" ? (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      icon={RefreshCw}
                      disabled={busy}
                      onClick={() => void regenerate(row.id)}
                    >
                      New pass
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void cancel(row.id)}
                    >
                      Cancel
                    </Button>
                  </>
                ) : null}
              </div>
            </div>
          ))}
        </Card>
      </DataView>
    </div>
  );
}

const inputStyle: CSSProperties = {
  minHeight: 44,
  padding: "8px 12px",
  borderRadius: 10,
  border: "1px solid var(--line)",
  fontSize: 15,
  fontWeight: 500,
};
