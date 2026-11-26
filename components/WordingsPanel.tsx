"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Eye, History, RotateCcw, Save, Search, Upload } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

type WordingRow = {
  key: string;
  group_name: string;
  description?: string | null;
  default_text: string;
  published_text?: string | null;
  draft_text?: string | null;
  current_text: string;
  is_override: boolean;
  has_draft?: boolean;
  status?: string | null;
  editable: boolean;
  max_length?: number | null;
  placeholders?: string[] | null;
};

type HistoryRow = {
  id: string;
  old_text?: string | null;
  new_text: string;
  at: string;
};

export function WordingsPanel({ tenantId }: { tenantId: string }) {
  const [rows, setRows] = useState<WordingRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [historyKey, setHistoryKey] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);

  const load = useCallback(async () => {
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("list_wordings_v1", {
        p_tenant_id: tenantId,
        p_lang: "en",
      });
      if (error) throw error;
      const list = Array.isArray(data) ? (data as WordingRow[]) : [];
      setRows(list);
      const next: Record<string, string> = {};
      for (const row of list) next[row.key] = row.current_text;
      setDrafts(next);
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    }
  }, [tenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.key.toLowerCase().includes(q) ||
        r.group_name.toLowerCase().includes(q) ||
        r.default_text.toLowerCase().includes(q) ||
        r.current_text.toLowerCase().includes(q) ||
        (r.description || "").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const groups = useMemo(() => {
    const map = new Map<string, WordingRow[]>();
    for (const row of filtered) {
      const list = map.get(row.group_name) || [];
      list.push(row);
      map.set(row.group_name, list);
    }
    return [...map.entries()];
  }, [filtered]);

  const draftCount = useMemo(
    () => rows.filter((r) => r.has_draft || (drafts[r.key] || "") !== r.current_text).length,
    [rows, drafts],
  );

  const pendingServerDrafts = useMemo(() => rows.filter((r) => r.has_draft).length, [rows]);

  const previewLabels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const row of rows) {
      const local = drafts[row.key];
      const dirty = local !== undefined && local !== row.current_text;
      map[row.key] = dirty ? local : row.current_text;
    }
    return map;
  }, [rows, drafts]);

  async function saveDraft(key: string) {
    const text = (drafts[key] || "").trim();
    setBusyKey(key);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("set_wording_v1", {
        p_tenant_id: tenantId,
        p_key: key,
        p_text: text,
        p_lang: "en",
        p_status: "draft",
      });
      if (error) throw error;
      await load();
      setMessage("Draft saved — residents still see the published text.");
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusyKey(null);
    }
  }

  async function publishAll() {
    setBusyAll(true);
    setMessage(null);
    try {
      const supabase = createClient();
      // Persist any unsaved editor changes as drafts first
      const dirty = rows.filter((r) => (drafts[r.key] || "").trim() !== r.current_text);
      for (const row of dirty) {
        const { error } = await supabase.rpc("set_wording_v1", {
          p_tenant_id: tenantId,
          p_key: row.key,
          p_text: (drafts[row.key] || "").trim(),
          p_lang: "en",
          p_status: "draft",
        });
        if (error) throw error;
      }
      const { data, error } = await supabase.rpc("publish_wordings_v1", {
        p_tenant_id: tenantId,
        p_lang: "en",
        p_keys: null,
      });
      if (error) throw error;
      await load();
      const n = (data as { published?: number } | null)?.published ?? 0;
      setMessage(n ? `Published ${n} wording${n === 1 ? "" : "s"}.` : "Nothing to publish.");
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusyAll(false);
    }
  }

  async function discardDraft(key: string) {
    setBusyKey(key);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("discard_wording_draft_v1", {
        p_tenant_id: tenantId,
        p_key: key,
        p_lang: "en",
      });
      if (error) throw error;
      await load();
      setMessage("Draft discarded.");
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusyKey(null);
    }
  }

  async function reset(key: string) {
    setBusyKey(key);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("reset_wording_v1", {
        p_tenant_id: tenantId,
        p_key: key,
        p_lang: "en",
      });
      if (error) throw error;
      await load();
      setMessage("Reset to default (published).");
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusyKey(null);
    }
  }

  async function openHistory(key: string) {
    setHistoryKey(key);
    setHistory([]);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("list_wording_history_v1", {
        p_tenant_id: tenantId,
        p_key: key,
        p_lang: "en",
        p_limit: 20,
      });
      if (error) throw error;
      setHistory(Array.isArray(data) ? (data as HistoryRow[]) : []);
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    }
  }

  async function restore(historyId: string) {
    setBusyAll(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("restore_wording_v1", {
        p_tenant_id: tenantId,
        p_history_id: historyId,
      });
      if (error) throw error;
      setHistoryKey(null);
      await load();
      setMessage("Restored into draft — publish when ready.");
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusyAll(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card style={{ padding: 16 }}>
        <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}>
          Search wordings
          <div style={{ position: "relative" }}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="nav, empty, approve…"
              style={{ ...inputStyle, paddingRight: 36 }}
            />
            <Search
              size={16}
              style={{ position: "absolute", right: 12, top: 14, color: "var(--ink-faint)" }}
            />
          </div>
        </label>
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            marginTop: 12,
            alignItems: "center",
          }}
        >
          <Button
            type="button"
            variant="secondary"
            icon={Eye}
            onClick={() => setPreview((v) => !v)}
          >
            {preview ? "Hide preview" : "View as resident"}
          </Button>
          <Button
            type="button"
            icon={Upload}
            disabled={busyAll || (pendingServerDrafts === 0 && draftCount === 0)}
            onClick={() => void publishAll()}
          >
            {busyAll ? "Publishing…" : `Publish drafts${pendingServerDrafts ? ` (${pendingServerDrafts})` : ""}`}
          </Button>
          {pendingServerDrafts > 0 ? (
            <Badge tone="warning">{pendingServerDrafts} draft pending</Badge>
          ) : (
            <Badge tone="neutral">All published</Badge>
          )}
        </div>
        {message ? (
          <p style={{ margin: "10px 0 0", color: "var(--ink-muted)", fontSize: 13 }}>{message}</p>
        ) : null}
      </Card>

      {preview ? (
        <Card style={{ padding: 16, background: "rgba(5,150,105,0.06)" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 16 }}>Resident preview</h2>
          <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--ink-muted)" }}>
            How key labels would look with your drafts (not live until Publish).
          </p>
          <div style={{ display: "grid", gap: 10, maxWidth: 420 }}>
            <PreviewChip label="Nav home" value={previewLabels.nav_home || "Home"} />
            <PreviewChip label="Nav visitors" value={previewLabels.nav_visitors || "Visitors"} />
            <PreviewChip label="Approve" value={previewLabels.action_approve || "Approve"} />
            <PreviewChip label="Deny" value={previewLabels.action_deny || "Deny"} />
            <PreviewChip
              label="Empty visitors"
              value={previewLabels.empty_visitors || "No visitors yet"}
            />
          </div>
        </Card>
      ) : null}

      {historyKey ? (
        <Card style={{ padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>History · {historyKey}</h2>
            <Button type="button" variant="ghost" onClick={() => setHistoryKey(null)}>
              Close
            </Button>
          </div>
          {history.length === 0 ? (
            <p style={{ margin: "12px 0 0", color: "var(--ink-muted)", fontSize: 13 }}>No history yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
              {history.map((h) => (
                <div
                  key={h.id}
                  style={{
                    borderTop: "1px solid var(--line)",
                    paddingTop: 10,
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{h.new_text}</div>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>
                      was “{h.old_text || "—"}” · {new Date(h.at).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busyAll}
                    onClick={() => void restore(h.id)}
                  >
                    Restore to draft
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {groups.map(([group, items]) => (
        <section key={group} style={{ display: "grid", gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 15, textTransform: "capitalize" }}>{group}</h2>
          {items.map((row) => {
            const value = drafts[row.key] || "";
            const dirty = value !== row.current_text;
            const len = value.length;
            return (
              <Card key={row.key} style={{ padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <div>
                    <strong style={{ fontSize: 14 }}>{row.key}</strong>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
                      {row.description || `Default: ${row.default_text}`}
                    </div>
                    {row.published_text && row.has_draft ? (
                      <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>
                        Live: “{row.published_text}”
                      </div>
                    ) : null}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {row.has_draft ? <Badge tone="warning">Draft</Badge> : null}
                    {row.is_override && !row.has_draft ? (
                      <Badge tone="success">Published</Badge>
                    ) : null}
                    {!row.is_override && !row.has_draft ? (
                      <Badge tone="neutral">Default</Badge>
                    ) : null}
                    {dirty ? <Badge tone="success">Unsaved</Badge> : null}
                  </div>
                </div>
                <input
                  value={value}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [row.key]: e.target.value }))}
                  maxLength={row.max_length || undefined}
                  style={{ ...inputStyle, marginTop: 10 }}
                />
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                    marginTop: 10,
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontSize: 12, color: "var(--ink-faint)" }}>
                    {len}
                    {row.max_length ? ` / ${row.max_length}` : ""} chars
                    {row.placeholders?.length
                      ? ` · keep {${row.placeholders.join("}, {")}}`
                      : ""}
                  </span>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Button
                      type="button"
                      variant="ghost"
                      icon={History}
                      disabled={busyKey === row.key}
                      onClick={() => void openHistory(row.key)}
                    >
                      History
                    </Button>
                    {row.has_draft ? (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={busyKey === row.key}
                        onClick={() => void discardDraft(row.key)}
                      >
                        Discard draft
                      </Button>
                    ) : null}
                    {row.is_override ? (
                      <Button
                        type="button"
                        variant="ghost"
                        icon={RotateCcw}
                        disabled={busyKey === row.key}
                        onClick={() => void reset(row.key)}
                      >
                        Reset
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      icon={Save}
                      disabled={busyKey === row.key || !dirty}
                      onClick={() => void saveDraft(row.key)}
                    >
                      Save draft
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </section>
      ))}
    </div>
  );
}

function PreviewChip({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 12,
        alignItems: "center",
        padding: "10px 12px",
        borderRadius: 10,
        background: "var(--paper, #fff)",
        border: "1px solid var(--line)",
      }}
    >
      <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>{label}</span>
      <strong style={{ fontSize: 15 }}>{value}</strong>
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
