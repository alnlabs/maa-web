"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { ClipboardList, MessageSquarePlus, Plus } from "lucide-react";
import { LABEL_DEFAULTS } from "@society/contract";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataView } from "@/components/ui/DataView";
import { Icon, IconBadge } from "@/components/ui/Icon";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

type RequestRow = {
  id: string;
  title: string;
  category: string;
  status: string;
  flat_number?: string | null;
  version: number;
  updated_at: string;
  created_at: string;
};

type MessageRow = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
};

const CATEGORIES = ["general", "maintenance", "complaint", "billing"] as const;

export function RequestsPanel({
  tenantId,
  canManageOffice,
}: {
  tenantId: string;
  canManageOffice: boolean;
}) {
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [state, setState] = useState<"loading" | "empty" | "error" | "success">("loading");
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("general");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [thread, setThread] = useState<MessageRow[]>([]);
  const [reply, setReply] = useState("");

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("list_requests_v1", {
        p_tenant_id: tenantId,
        p_status: null,
        p_limit: 50,
      });
      if (rpcError) throw rpcError;
      const list = Array.isArray(data) ? (data as RequestRow[]) : [];
      setRows(list);
      setState(list.length ? "success" : "empty");
    } catch (err) {
      setError(errorMessage(mapRpcError(err)));
      setState("error");
    }
  }, [tenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createRequest() {
    if (!title.trim()) {
      setMessage("Enter a short title.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("create_request_v1", {
        p_tenant_id: tenantId,
        p_title: title.trim(),
        p_category: category,
        p_body: body.trim() || null,
        p_flat_id: null,
        p_idempotency_key: crypto.randomUUID(),
      });
      if (rpcError) throw rpcError;
      setTitle("");
      setBody("");
      setCategory("general");
      const created = data as RequestRow;
      setSelectedId(created.id);
      await load();
      await openThread(created.id);
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function openThread(id: string) {
    setSelectedId(id);
    setReply("");
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("get_request_v1", {
        p_tenant_id: tenantId,
        p_request_id: id,
      });
      if (rpcError) throw rpcError;
      const payload = data as { messages?: MessageRow[] };
      setThread(Array.isArray(payload.messages) ? payload.messages : []);
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    }
  }

  async function sendReply() {
    if (!selectedId || !reply.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("add_request_message_v1", {
        p_tenant_id: tenantId,
        p_request_id: selectedId,
        p_body: reply.trim(),
      });
      if (rpcError) throw rpcError;
      setReply("");
      await openThread(selectedId);
      await load();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(row: RequestRow, status: string) {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("set_request_status_v1", {
        p_tenant_id: tenantId,
        p_request_id: row.id,
        p_status: status,
        p_version: row.version,
      });
      if (rpcError) throw rpcError;
      await load();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card style={{ padding: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <IconBadge icon={Plus} size={36} />
          <div>
            <strong style={{ display: "block" }}>{LABEL_DEFAULTS.action_raise_request}</strong>
            <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
              Tell the office what needs attention.
            </span>
          </div>
        </div>
        <div style={{ display: "grid", gap: 10, maxWidth: 520 }}>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Leak in bathroom"
              style={inputStyle}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
              style={inputStyle}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Details (optional)
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              style={{ ...inputStyle, minHeight: 88, resize: "vertical" }}
            />
          </label>
          <Button type="button" icon={Plus} disabled={busy} onClick={() => void createRequest()}>
            {LABEL_DEFAULTS.action_raise_request}
          </Button>
          {message ? (
            <p style={{ margin: 0, color: "var(--danger)", fontSize: 13 }}>{message}</p>
          ) : null}
        </div>
      </Card>

      <DataView
        state={state}
        emptyIcon={ClipboardList}
        emptyActionIcon={Plus}
        emptyTitle={LABEL_DEFAULTS.empty_requests}
        emptyBody="Raise a complaint or help request for the office."
        emptyActionLabel="Refresh"
        onEmptyAction={() => void load()}
        errorMessage={error || undefined}
        onRetry={() => void load()}
      >
        <div
          style={{
            display: "grid",
            gap: 16,
            gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 1fr)",
          }}
          className="requests-split"
        >
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {rows.map((row, idx) => (
              <button
                key={row.id}
                type="button"
                onClick={() => void openThread(row.id)}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  padding: "12px 14px",
                  border: "none",
                  borderTop: idx === 0 ? "none" : "1px solid var(--line)",
                  background:
                    selectedId === row.id ? "rgba(5, 150, 105, 0.08)" : "transparent",
                  cursor: "pointer",
                  minHeight: 56,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Icon icon={ClipboardList} size="sm" style={{ color: "var(--brand-strong)" }} />
                  <strong style={{ fontSize: 14 }}>{row.title}</strong>
                  <Badge tone={row.status === "open" ? "warning" : "neutral"}>{row.status}</Badge>
                </div>
                <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>
                  {[row.category, row.flat_number ? `Flat ${row.flat_number}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
                {canManageOffice && row.status !== "closed" ? (
                  <div style={{ display: "flex", gap: 6, marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
                    {row.status === "open" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => void setStatus(row, "in_progress")}
                      >
                        Start
                      </Button>
                    ) : null}
                    {row.status !== "resolved" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => void setStatus(row, "resolved")}
                      >
                        Resolve
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void setStatus(row, "closed")}
                    >
                      Close
                    </Button>
                  </div>
                ) : null}
              </button>
            ))}
          </Card>

          <Card style={{ padding: 16 }}>
            {selectedId ? (
              <div style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <IconBadge icon={MessageSquarePlus} size={32} />
                  <strong>Thread</strong>
                </div>
                <div style={{ display: "grid", gap: 8, maxHeight: 320, overflow: "auto" }}>
                  {thread.length === 0 ? (
                    <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 13 }}>
                      No messages yet.
                    </p>
                  ) : (
                    thread.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          padding: 10,
                          borderRadius: 10,
                          background: "rgba(15, 23, 42, 0.04)",
                          fontSize: 14,
                        }}
                      >
                        {m.body}
                        <div style={{ fontSize: 11, color: "var(--ink-faint)", marginTop: 4 }}>
                          {new Date(m.created_at).toLocaleString("en-IN")}
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  rows={3}
                  placeholder="Add a reply…"
                  style={{ ...inputStyle, minHeight: 72, resize: "vertical" }}
                />
                <Button type="button" disabled={busy || !reply.trim()} onClick={() => void sendReply()}>
                  Send reply
                </Button>
              </div>
            ) : (
              <p style={{ margin: 0, color: "var(--ink-muted)" }}>Select a request to view the thread.</p>
            )}
          </Card>
        </div>
      </DataView>
      <style>{`
        @media (max-width: 860px) {
          .requests-split { grid-template-columns: 1fr !important; }
        }
      `}</style>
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
