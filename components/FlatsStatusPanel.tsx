"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, Link2, MessageCircle, RefreshCw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { mapRpcError, errorMessage } from "@/lib/errors";
import {
  type FlatStatusFilter,
  type FlatStatusRow,
  flatStatusLabel,
  flatStatusTone,
  summarizeFlats,
  flatBucket,
} from "@/lib/flatStatus";
import { inviteJoinUrl, inviteWhatsAppUrl } from "@/lib/inviteLink";
import { createClient } from "@/lib/supabase/client";

type InviteResult = {
  invite_id: string;
  flat_id: string;
  flat_number: string;
  role: string;
  code: string;
};

const FILTERS: { key: FlatStatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "none", label: "Not invited" },
  { key: "pending", label: "Pending" },
  { key: "joined", label: "Joined" },
  { key: "expired", label: "Expired" },
];

export function FlatsStatusPanel({ tenantId }: { tenantId: string }) {
  const router = useRouter();
  const [flats, setFlats] = useState<FlatStatusRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FlatStatusFilter>("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [latest, setLatest] = useState<InviteResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const supabase = createClient();
        const { data, error } = await supabase.rpc("list_flats_v1", { p_tenant_id: tenantId });
        if (error) throw error;
        if (!cancelled) setFlats(Array.isArray(data) ? (data as FlatStatusRow[]) : []);
      } catch (err) {
        if (!cancelled) setMessage(errorMessage(mapRpcError(err)));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tenantId]);

  async function refresh() {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("list_flats_v1", { p_tenant_id: tenantId });
    if (error) throw error;
    setFlats(Array.isArray(data) ? (data as FlatStatusRow[]) : []);
  }

  const summary = useMemo(() => summarizeFlats(flats), [flats]);

  const rows = useMemo(() => {
    const q = query.trim().toUpperCase();
    return flats.filter((flat) => {
      if (filter !== "all" && flatBucket(flat) !== filter) return false;
      if (!q) return true;
      const hay = `${flat.number} ${flat.block || ""} ${flat.floor ?? ""}`.toUpperCase();
      return hay.includes(q);
    });
  }, [flats, filter, query]);

  async function inviteFlat(flat: FlatStatusRow) {
    setBusyId(flat.id);
    setMessage(null);
    setLatest(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("create_invites_v1", {
        p_tenant_id: tenantId,
        p_flat_ids: [flat.id],
        p_role: "owner",
      });
      if (error) throw error;
      const result = data as { invites?: InviteResult[] };
      const invite = result.invites?.[0] || null;
      if (!invite) {
        setMessage("Could not create invite.");
        return;
      }
      setLatest(invite);
      setMessage(
        flatBucket(flat) === "pending"
          ? `Replaced pending invite for ${flat.number}. Share the new link.`
          : `Invite ready for ${flat.number}.`,
      );
      await refresh();
      router.refresh();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusyId(null);
    }
  }

  async function copyLink() {
    if (!latest) return;
    await navigator.clipboard.writeText(inviteJoinUrl(latest.code));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        {FILTERS.map((item) => {
          const count = summary[item.key];
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              style={{
                minHeight: 36,
                padding: "0 12px",
                borderRadius: 9999,
                border: active ? "1px solid var(--brand)" : "1px solid var(--line)",
                background: active ? "rgba(5, 150, 105, 0.1)" : "var(--paper-raised)",
                color: active ? "var(--brand-strong)" : "var(--ink-muted)",
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {item.label}
              <span style={{ marginLeft: 6, opacity: 0.8 }}>{count}</span>
            </button>
          );
        })}
      </div>

      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          minHeight: 44,
          padding: "0 12px",
          borderRadius: 12,
          border: "1px solid var(--line)",
          background: "var(--paper)",
          width: "100%",
          maxWidth: 360,
        }}
      >
        <Icon icon={Search} size="sm" style={{ color: "var(--ink-faint)" }} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search flat…"
          aria-label="Search flats"
          style={{
            border: "none",
            outline: "none",
            background: "transparent",
            fontSize: 14,
            width: "100%",
            minHeight: 42,
          }}
        />
      </label>

      {message ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--ink-muted)" }}>{message}</p>
      ) : null}

      {latest ? (
        <Card style={{ padding: 14, background: "rgba(5, 150, 105, 0.06)" }}>
          <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
            Join link · {latest.flat_number}
          </div>
          <div
            style={{
              marginTop: 4,
              fontSize: 13,
              wordBreak: "break-all",
              fontFamily: "ui-monospace, monospace",
            }}
          >
            {inviteJoinUrl(latest.code)}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
            <Button type="button" variant="secondary" icon={Copy} style={{ minHeight: 40 }} onClick={copyLink}>
              {copied ? "Copied" : "Copy link"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              icon={MessageCircle}
              style={{ minHeight: 40 }}
              onClick={() =>
                window.open(
                  inviteWhatsAppUrl(latest.flat_number, latest.code),
                  "_blank",
                  "noopener,noreferrer",
                )
              }
            >
              WhatsApp
            </Button>
            <Button
              type="button"
              variant="ghost"
              icon={X}
              style={{ minHeight: 40 }}
              onClick={() => setLatest(null)}
            >
              Dismiss
            </Button>
          </div>
        </Card>
      ) : null}

      <Card style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ maxHeight: "min(62vh, 560px)", overflow: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: "left" }}>
                {["Flat", "Wing", "Status", ""].map((h) => (
                  <th
                    key={h || "act"}
                    style={{
                      padding: "10px 14px",
                      position: "sticky",
                      top: 0,
                      background: "var(--paper-raised)",
                      borderBottom: "1px solid var(--line)",
                      fontSize: 12,
                      color: "var(--ink-muted)",
                      fontWeight: 600,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} style={{ padding: 20, color: "var(--ink-muted)" }}>
                    Loading flats…
                  </td>
                </tr>
              ) : null}
              {!loading && !rows.length ? (
                <tr>
                  <td colSpan={4} style={{ padding: 20, color: "var(--ink-muted)" }}>
                    No flats match this filter.
                  </td>
                </tr>
              ) : null}
              {rows.map((flat) => {
                const tone = flatStatusTone(flat);
                const bucket = flatBucket(flat);
                let actionLabel = "Invite";
                let ActionIcon = Link2;
                if (busyId === flat.id) actionLabel = "…";
                else if (bucket === "pending") {
                  actionLabel = "Replace";
                  ActionIcon = RefreshCw;
                } else if (bucket === "joined") actionLabel = "Invite more";
                else if (bucket === "expired") {
                  actionLabel = "Renew";
                  ActionIcon = RefreshCw;
                }

                return (
                  <tr key={flat.id} style={{ borderTop: "1px solid var(--line)" }}>
                    <td style={{ padding: "10px 14px", fontWeight: 600 }}>{flat.number}</td>
                    <td style={{ padding: "10px 14px", color: "var(--ink-muted)" }}>
                      {flat.block || "—"}
                      {flat.floor != null ? ` · ${flat.floor}` : ""}
                    </td>
                    <td style={{ padding: "10px 14px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          fontSize: 11,
                          fontWeight: 600,
                          color: tone.color,
                          background: tone.bg,
                          padding: "3px 8px",
                          borderRadius: 9999,
                        }}
                      >
                        {flatStatusLabel(flat)}
                      </span>
                    </td>
                    <td style={{ padding: "8px 14px", textAlign: "right" }}>
                      <button
                        type="button"
                        disabled={busyId === flat.id}
                        onClick={() => inviteFlat(flat)}
                        style={{
                          background: "none",
                          border: "none",
                          color: "var(--brand-strong)",
                          fontWeight: 600,
                          fontSize: 13,
                          cursor: busyId === flat.id ? "wait" : "pointer",
                          padding: 0,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        {busyId !== flat.id ? <Icon icon={ActionIcon} size={14} /> : null}
                        {actionLabel}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <p style={{ margin: 0, fontSize: 12, color: "var(--ink-muted)" }}>
        Showing {rows.length} of {flats.length}.{" "}
        <Link
          href="/admin"
          style={{
            color: "var(--brand-strong)",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <Icon icon={ArrowLeft} size={14} />
          Back to Manage
        </Link>
      </p>
    </div>
  );
}
