"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Copy, Link2, MessageCircle, RefreshCw, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon, IconBadge } from "@/components/ui/Icon";
import { mapRpcError, errorMessage } from "@/lib/errors";
import { type FlatStatusRow, flatBucket, flatStatusLabel } from "@/lib/flatStatus";
import { inviteJoinUrl, inviteWhatsAppUrl } from "@/lib/inviteLink";
import { createClient } from "@/lib/supabase/client";

type InviteResult = {
  invite_id: string;
  flat_id: string;
  flat_number: string;
  role: string;
  code: string;
};

export function InvitesPanel({ tenantId }: { tenantId: string }) {
  const router = useRouter();
  const [flats, setFlats] = useState<FlatStatusRow[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<FlatStatusRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [latest, setLatest] = useState<InviteResult | null>(null);
  const [copied, setCopied] = useState<"link" | "code" | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("list_flats_v1", { p_tenant_id: tenantId });
        if (error || cancelled) return;
        setFlats(Array.isArray(data) ? (data as FlatStatusRow[]) : []);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tenantId]);

  const suggestions = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q || selected) return [];
    return flats
      .filter((f) => `${f.number} ${f.block || ""}`.toUpperCase().includes(q))
      .slice(0, 6);
  }, [flats, query, selected]);

  async function generateForFlat() {
    if (!selected) {
      setMessage("Pick a flat first.");
      return;
    }
    setBusy(true);
    setMessage(null);
    setLatest(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("create_invites_v1", {
        p_tenant_id: tenantId,
        p_flat_ids: [selected.id],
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
      setMessage(`Join link ready for ${invite.flat_number}.`);
      const { data: refreshed } = await supabase.rpc("list_flats_v1", { p_tenant_id: tenantId });
      if (Array.isArray(refreshed)) setFlats(refreshed as FlatStatusRow[]);
      router.refresh();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function copyText(kind: "link" | "code", value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    window.setTimeout(() => setCopied((c) => (c === kind ? null : c)), 1500);
  }

  const joinUrl = latest ? inviteJoinUrl(latest.code) : "";
  const selectedBucket = selected ? flatBucket(selected) : null;

  return (
    <Card style={{ padding: 16 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 6,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <IconBadge icon={UserPlus} size={36} />
          <h2 style={{ margin: 0, fontSize: 17 }}>Quick invite</h2>
        </div>
        <Link
          href="/admin/flats"
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "var(--brand-strong)",
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          Flat status
          <Icon icon={ArrowRight} size="sm" />
        </Link>
      </div>
      <p style={{ margin: "0 0 12px", color: "var(--ink-muted)", fontSize: 13, lineHeight: 1.4 }}>
        Generate a join link for one flat. For the full picture, open Flat status.
      </p>

      <label style={{ display: "grid", gap: 6, position: "relative" }}>
        <span style={{ fontSize: 12, fontWeight: 600 }}>Flat</span>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(null);
            setLatest(null);
          }}
          placeholder="e.g. A101"
          autoComplete="off"
          style={{
            minHeight: 44,
            padding: "0 12px",
            borderRadius: 12,
            border: "1px solid var(--line)",
            background: "var(--paper)",
            fontSize: 14,
          }}
        />
        {suggestions.length ? (
          <ul
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              zIndex: 5,
              margin: "4px 0 0",
              padding: 0,
              listStyle: "none",
              background: "var(--paper-raised)",
              border: "1px solid var(--line)",
              borderRadius: 12,
              boxShadow: "0 12px 28px rgba(15, 23, 42, 0.12)",
              overflow: "hidden",
            }}
          >
            {suggestions.map((flat) => (
              <li key={flat.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelected(flat);
                    setQuery(flat.number);
                    setLatest(null);
                    setMessage(null);
                  }}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "10px 12px",
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    fontSize: 14,
                    fontWeight: 600,
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <span>{flat.number}</span>
                  <span style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-muted)" }}>
                    {flatStatusLabel(flat)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </label>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        <Button
          type="button"
          icon={selectedBucket === "pending" ? RefreshCw : Link2}
          disabled={busy || !selected}
          onClick={generateForFlat}
        >
          {busy
            ? "Creating…"
            : selectedBucket === "pending"
              ? `Replace link for ${selected?.number}`
              : selected
                ? `Generate link for ${selected.number}`
                : "Generate join link"}
        </Button>
      </div>

      {message ? (
        <p style={{ margin: "10px 0 0", fontSize: 13, color: "var(--ink-muted)" }}>{message}</p>
      ) : null}

      {latest ? (
        <div
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 12,
            border: "1px solid var(--line)",
            background: "rgba(5, 150, 105, 0.06)",
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ fontSize: 13, wordBreak: "break-all", fontFamily: "ui-monospace, monospace" }}>
            {joinUrl}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <Button
              type="button"
              variant="secondary"
              icon={Copy}
              style={{ minHeight: 40 }}
              onClick={() => copyText("link", joinUrl)}
            >
              {copied === "link" ? "Copied" : "Copy link"}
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
          </div>
        </div>
      ) : null}
    </Card>
  );
}
