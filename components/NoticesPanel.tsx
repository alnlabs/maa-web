"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Bell, Pin, Plus } from "lucide-react";
import { LABEL_DEFAULTS } from "@society/contract";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataView } from "@/components/ui/DataView";
import { Icon, IconBadge } from "@/components/ui/Icon";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

type NoticeRow = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  created_at: string;
  read: boolean;
};

export function NoticesPanel({
  tenantId,
  canPost,
}: {
  tenantId: string;
  canPost: boolean;
}) {
  const [rows, setRows] = useState<NoticeRow[]>([]);
  const [state, setState] = useState<"loading" | "empty" | "error" | "success">("loading");
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("list_notices_v1", {
        p_tenant_id: tenantId,
        p_limit: 50,
      });
      if (rpcError) throw rpcError;
      const list = Array.isArray(data) ? (data as NoticeRow[]) : [];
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

  async function postNotice() {
    if (!title.trim() || !body.trim()) {
      setMessage("Title and body are required.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("create_notice_v1", {
        p_tenant_id: tenantId,
        p_title: title.trim(),
        p_body: body.trim(),
        p_pinned: pinned,
      });
      if (rpcError) throw rpcError;
      setTitle("");
      setBody("");
      setPinned(false);
      await load();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function openNotice(row: NoticeRow) {
    setOpenId(row.id);
    if (row.read) return;
    try {
      const supabase = createClient();
      await supabase.rpc("mark_notice_read_v1", {
        p_tenant_id: tenantId,
        p_notice_id: row.id,
      });
      setRows((prev) => prev.map((n) => (n.id === row.id ? { ...n, read: true } : n)));
    } catch {
      /* read receipt is best-effort */
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {canPost ? (
        <Card style={{ padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <IconBadge icon={Plus} size={36} />
            <div>
              <strong style={{ display: "block" }}>{LABEL_DEFAULTS.action_post_notice}</strong>
              <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                Announce something to the whole society.
              </span>
            </div>
          </div>
          <div style={{ display: "grid", gap: 10, maxWidth: 560 }}>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Water shutdown tomorrow"
                style={inputStyle}
              />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Body
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                style={{ ...inputStyle, minHeight: 100, resize: "vertical" }}
              />
            </label>
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontSize: 13,
                fontWeight: 600,
                minHeight: 44,
              }}
            >
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
              />
              Pin to top
            </label>
            <Button type="button" icon={Plus} disabled={busy} onClick={() => void postNotice()}>
              {LABEL_DEFAULTS.action_post_notice}
            </Button>
            {message ? (
              <p style={{ margin: 0, color: "var(--danger)", fontSize: 13 }}>{message}</p>
            ) : null}
          </div>
        </Card>
      ) : null}

      <DataView
        state={state}
        emptyIcon={Bell}
        emptyActionIcon={Plus}
        emptyTitle={LABEL_DEFAULTS.empty_notices}
        emptyBody="Society announcements will show here with read receipts."
        emptyActionLabel="Refresh"
        onEmptyAction={() => void load()}
        errorMessage={error || undefined}
        onRetry={() => void load()}
      >
        <div style={{ display: "grid", gap: 10 }}>
          {rows.map((row) => {
            const open = openId === row.id;
            return (
              <Card key={row.id} style={{ padding: 14 }}>
                <button
                  type="button"
                  onClick={() => void openNotice(row)}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <Icon icon={Bell} size="sm" style={{ color: "var(--brand-strong)" }} />
                    <strong style={{ fontSize: 15 }}>{row.title}</strong>
                    {row.pinned ? (
                      <Badge tone="warning" icon={Pin}>
                        Pinned
                      </Badge>
                    ) : null}
                    {!row.read ? <Badge tone="success">Unread</Badge> : null}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>
                    {new Date(row.created_at).toLocaleString("en-IN")}
                  </div>
                </button>
                {open ? (
                  <p style={{ margin: "12px 0 0", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>
                    {row.body}
                  </p>
                ) : (
                  <p
                    style={{
                      margin: "8px 0 0",
                      color: "var(--ink-muted)",
                      fontSize: 14,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {row.body}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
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
