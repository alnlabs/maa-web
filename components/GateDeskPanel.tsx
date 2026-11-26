"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import {
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  Shield,
  UserPlus,
} from "lucide-react";
import { LABEL_DEFAULTS } from "@society/contract";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataView } from "@/components/ui/DataView";
import { Icon } from "@/components/ui/Icon";
import { errorMessage, mapRpcError } from "@/lib/errors";
import {
  enqueueGateAction,
  loadGateQueue,
  removeGateAction,
  type GateQueuedAction,
} from "@/lib/gateOfflineQueue";
import { createClient } from "@/lib/supabase/client";
import { useVisitorPendingRealtime } from "@/lib/visitorRealtime";
import { type VisitorRow, visitorStatusLabel } from "@/lib/visitors";

type Tab = "expecting" | "waiting" | "inside";

const TABS: { key: Tab; label: string }[] = [
  { key: "expecting", label: LABEL_DEFAULTS.gate_expecting },
  { key: "waiting", label: LABEL_DEFAULTS.gate_waiting },
  { key: "inside", label: LABEL_DEFAULTS.gate_inside },
];

export function GateDeskPanel({ tenantId }: { tenantId: string }) {
  const [tab, setTab] = useState<Tab>("expecting");
  const [rows, setRows] = useState<VisitorRow[]>([]);
  const [state, setState] = useState<"loading" | "empty" | "error" | "success">("loading");
  const [error, setError] = useState<string | null>(null);
  const [passCode, setPassCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [queueCount, setQueueCount] = useState(0);

  // Walk-in
  const [flats, setFlats] = useState<{ id: string; number: string }[]>([]);
  const [flatQuery, setFlatQuery] = useState("");
  const [flatId, setFlatId] = useState<string | null>(null);
  const [walkName, setWalkName] = useState("");
  const [walkPhone, setWalkPhone] = useState("");
  const [walkPurpose, setWalkPurpose] = useState("");

  const refreshQueueCount = useCallback(() => {
    setQueueCount(loadGateQueue(tenantId).length);
  }, [tenantId]);

  const replayQueue = useCallback(async () => {
    const queue = loadGateQueue(tenantId);
    if (!queue.length || !navigator.onLine) {
      refreshQueueCount();
      return;
    }
    const supabase = createClient();
    for (const action of queue) {
      try {
        if (action.type === "check_in") {
          const { error } = await supabase.rpc("gate_check_in_v1", {
            p_tenant_id: action.tenantId,
            p_pass_code: action.passCode || null,
            p_visitor_id: action.visitorId || null,
            p_idempotency_key: action.idempotencyKey,
          });
          if (error) throw error;
        } else if (action.type === "check_out") {
          const { error } = await supabase.rpc("gate_check_out_v1", {
            p_tenant_id: action.tenantId,
            p_visitor_id: action.visitorId,
            p_idempotency_key: action.idempotencyKey,
          });
          if (error) throw error;
        } else if (action.type === "walk_in") {
          const { error } = await supabase.rpc("gate_walk_in_v1", {
            p_tenant_id: action.tenantId,
            p_flat_id: action.flatId,
            p_name: action.name,
            p_phone: action.phone || null,
            p_purpose: action.purpose || null,
          });
          if (error) throw error;
        }
        removeGateAction(tenantId, action.id);
      } catch (err) {
        setMessage(
          `Queued action could not sync: ${errorMessage(mapRpcError(err))}. Fix or clear and retry.`,
        );
        break;
      }
    }
    refreshQueueCount();
  }, [tenantId, refreshQueueCount]);

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      await replayQueue();
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("gate_list_visitors_v1", {
        p_tenant_id: tenantId,
        p_tab: tab,
      });
      if (rpcError) throw rpcError;
      const list = Array.isArray(data) ? (data as VisitorRow[]) : [];
      setRows(list);
      setState(list.length ? "success" : "empty");
    } catch (err) {
      setError(errorMessage(mapRpcError(err)));
      setState("error");
    }
  }, [tenantId, tab, replayQueue]);

  useEffect(() => {
    void load();
  }, [load]);

  useVisitorPendingRealtime({
    tenantId,
    onPendingChange: () => {
      void load();
    },
    notifyWhenHidden: false,
  });

  useEffect(() => {
    refreshQueueCount();
    const onOnline = () => {
      setOnline(true);
      void load();
    };
    const onOffline = () => setOnline(false);
    setOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [load, refreshQueueCount]);

  function queueOrThrow(action: GateQueuedAction, offlineMessage: string) {
    enqueueGateAction(action);
    refreshQueueCount();
    setMessage(offlineMessage);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("list_flats_v1", { p_tenant_id: tenantId });
        if (cancelled || !Array.isArray(data)) return;
        setFlats(
          (data as { id: string; number: string }[]).map((f) => ({
            id: f.id,
            number: f.number,
          })),
        );
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tenantId]);

  async function checkInByCode() {
    if (!passCode.trim()) {
      setMessage("Enter a pass code.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const idempotencyKey = crypto.randomUUID();
    const action: GateQueuedAction = {
      id: crypto.randomUUID(),
      tenantId,
      type: "check_in",
      passCode: passCode.trim(),
      visitorId: null,
      idempotencyKey,
      createdAt: new Date().toISOString(),
    };
    try {
      if (!navigator.onLine) {
        queueOrThrow(action, "Offline — check-in saved and will sync when back online.");
        setPassCode("");
        return;
      }
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("gate_check_in_v1", {
        p_tenant_id: tenantId,
        p_pass_code: passCode.trim(),
        p_visitor_id: null,
        p_idempotency_key: idempotencyKey,
      });
      if (rpcError) throw rpcError;
      setPassCode("");
      setTab("inside");
      await load();
    } catch (err) {
      queueOrThrow(action, `Saved offline: ${errorMessage(mapRpcError(err))}`);
      setPassCode("");
    } finally {
      setBusy(false);
    }
  }

  async function checkInVisitor(id: string) {
    setBusy(true);
    setMessage(null);
    const idempotencyKey = crypto.randomUUID();
    const action: GateQueuedAction = {
      id: crypto.randomUUID(),
      tenantId,
      type: "check_in",
      passCode: null,
      visitorId: id,
      idempotencyKey,
      createdAt: new Date().toISOString(),
    };
    try {
      if (!navigator.onLine) {
        queueOrThrow(action, "Offline — check-in saved for sync.");
        return;
      }
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("gate_check_in_v1", {
        p_tenant_id: tenantId,
        p_pass_code: null,
        p_visitor_id: id,
        p_idempotency_key: idempotencyKey,
      });
      if (rpcError) throw rpcError;
      setTab("inside");
      await load();
    } catch (err) {
      queueOrThrow(action, `Saved offline: ${errorMessage(mapRpcError(err))}`);
    } finally {
      setBusy(false);
    }
  }

  async function checkOut(id: string) {
    setBusy(true);
    setMessage(null);
    const idempotencyKey = crypto.randomUUID();
    const action: GateQueuedAction = {
      id: crypto.randomUUID(),
      tenantId,
      type: "check_out",
      visitorId: id,
      idempotencyKey,
      createdAt: new Date().toISOString(),
    };
    try {
      if (!navigator.onLine) {
        queueOrThrow(action, "Offline — check-out saved for sync.");
        return;
      }
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("gate_check_out_v1", {
        p_tenant_id: tenantId,
        p_visitor_id: id,
        p_idempotency_key: idempotencyKey,
      });
      if (rpcError) throw rpcError;
      await load();
    } catch (err) {
      queueOrThrow(action, `Saved offline: ${errorMessage(mapRpcError(err))}`);
    } finally {
      setBusy(false);
    }
  }

  async function walkIn() {
    if (!flatId) {
      setMessage("Pick a flat.");
      return;
    }
    if (!walkName.trim()) {
      setMessage("Enter the visitor name.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const action: GateQueuedAction = {
      id: crypto.randomUUID(),
      tenantId,
      type: "walk_in",
      flatId,
      name: walkName.trim(),
      phone: walkPhone.trim() || null,
      purpose: walkPurpose.trim() || null,
      idempotencyKey: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    try {
      if (!navigator.onLine) {
        queueOrThrow(action, "Offline — walk-in saved for sync.");
        setWalkName("");
        setWalkPhone("");
        setWalkPurpose("");
        setFlatId(null);
        setFlatQuery("");
        return;
      }
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("gate_walk_in_v1", {
        p_tenant_id: tenantId,
        p_flat_id: flatId,
        p_name: walkName.trim(),
        p_phone: walkPhone.trim() || null,
        p_purpose: walkPurpose.trim() || null,
      });
      if (rpcError) throw rpcError;
      setWalkName("");
      setWalkPhone("");
      setWalkPurpose("");
      setFlatId(null);
      setFlatQuery("");
      setTab("waiting");
      await load();
    } catch (err) {
      queueOrThrow(action, `Saved offline: ${errorMessage(mapRpcError(err))}`);
      setWalkName("");
      setWalkPhone("");
      setWalkPurpose("");
      setFlatId(null);
      setFlatQuery("");
    } finally {
      setBusy(false);
    }
  }

  const flatSuggestions =
    flatQuery.trim() && !flatId
      ? flats
          .filter((f) => f.number.toUpperCase().includes(flatQuery.trim().toUpperCase()))
          .slice(0, 6)
      : [];

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <Badge tone={online ? "success" : "warning"}>{online ? "Online" : "Offline"}</Badge>
        {queueCount > 0 ? (
          <Badge tone="warning">
            {queueCount} queued · will sync in order
          </Badge>
        ) : (
          <Badge tone="neutral">Queue clear</Badge>
        )}
      </div>

      <Card style={{ padding: 16 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "end" }}>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600, flex: 1, minWidth: 180 }}>
            Pass code
            <input
              value={passCode}
              onChange={(e) => setPassCode(e.target.value.toUpperCase())}
              placeholder="Enter code"
              style={inputStyle}
            />
          </label>
          <Button type="button" icon={LogIn} disabled={busy} onClick={() => void checkInByCode()}>
            Check in
          </Button>
        </div>
        {message ? (
          <p style={{ margin: "10px 0 0", color: "var(--danger)", fontSize: 13 }}>{message}</p>
        ) : null}
      </Card>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {TABS.map((item) => (
          <Button
            key={item.key}
            type="button"
            variant={tab === item.key ? "primary" : "secondary"}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </Button>
        ))}
        <Button type="button" variant="ghost" icon={RefreshCw} onClick={() => void load()}>
          Refresh
        </Button>
      </div>

      <DataView
        state={state}
        emptyIcon={Shield}
        emptyTitle={TABS.find((t) => t.key === tab)?.label || "Gate"}
        emptyBody="No visitors in this list right now."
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
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <strong>{row.name}</strong>
                  <Badge tone="neutral">{visitorStatusLabel(row.status)}</Badge>
                </div>
                <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>
                  Flat {row.flat_number || "—"}
                  {row.purpose ? ` · ${row.purpose}` : ""}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {tab === "expecting" ? (
                  <Button
                    type="button"
                    icon={LogIn}
                    disabled={busy}
                    onClick={() => void checkInVisitor(row.id)}
                  >
                    Check in
                  </Button>
                ) : null}
                {tab === "inside" ? (
                  <Button
                    type="button"
                    variant="secondary"
                    icon={LogOut}
                    disabled={busy}
                    onClick={() => void checkOut(row.id)}
                  >
                    Check out
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </Card>
      </DataView>

      <Card style={{ padding: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <Icon icon={UserPlus} size="sm" style={{ color: "var(--brand-strong)" }} />
          <strong>Walk-in</strong>
        </div>
        <div style={{ display: "grid", gap: 10, maxWidth: 420 }}>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Flat
            <div style={{ position: "relative" }}>
              <input
                value={flatId ? flats.find((f) => f.id === flatId)?.number || flatQuery : flatQuery}
                onChange={(e) => {
                  setFlatId(null);
                  setFlatQuery(e.target.value);
                }}
                placeholder="Search flat"
                style={inputStyle}
              />
              <Icon
                icon={Search}
                size="sm"
                style={{ position: "absolute", right: 12, top: 13, color: "var(--ink-faint)" }}
              />
              {flatSuggestions.length ? (
                <div
                  style={{
                    position: "absolute",
                    zIndex: 5,
                    left: 0,
                    right: 0,
                    top: "100%",
                    background: "var(--surface)",
                    border: "1px solid var(--line)",
                    borderRadius: 10,
                    marginTop: 4,
                    overflow: "hidden",
                  }}
                >
                  {flatSuggestions.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setFlatId(f.id);
                        setFlatQuery(f.number);
                      }}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        padding: "10px 12px",
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        fontWeight: 600,
                      }}
                    >
                      {f.number}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Name
            <input
              value={walkName}
              onChange={(e) => setWalkName(e.target.value)}
              style={inputStyle}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Phone (optional)
            <input
              value={walkPhone}
              onChange={(e) => setWalkPhone(e.target.value)}
              style={inputStyle}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Purpose (optional)
            <input
              value={walkPurpose}
              onChange={(e) => setWalkPurpose(e.target.value)}
              style={inputStyle}
            />
          </label>
          <Button type="button" icon={UserPlus} disabled={busy} onClick={() => void walkIn()}>
            Send for approval
          </Button>
        </div>
      </Card>
    </div>
  );
}

const inputStyle: CSSProperties = {
  minHeight: 44,
  width: "100%",
  padding: "8px 12px",
  borderRadius: 10,
  border: "1px solid var(--line)",
  fontSize: 15,
  fontWeight: 500,
  boxSizing: "border-box",
};
