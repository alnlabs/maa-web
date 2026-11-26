"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

type TenantRow = {
  id: string;
  name: string;
  slug: string;
  state: string;
  plan_key?: string | null;
  plan_name?: string | null;
  trial_ends_at?: string | null;
  flat_count: number;
  member_count: number;
  created_at: string;
};

export function PlatformTenantsPanel() {
  const [rows, setRows] = useState<TenantRow[]>([]);
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("list_platform_tenants_v1", {
        p_query: query.trim() || null,
        p_state: stateFilter || null,
        p_limit: 50,
      });
      if (error) throw error;
      setRows(Array.isArray(data) ? (data as TenantRow[]) : []);
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }, [query, stateFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card style={{ padding: 16 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600, flex: 1, minWidth: 180 }}>
            Search
            <div style={{ position: "relative" }}>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Name or slug"
                style={{ ...inputStyle, paddingRight: 36 }}
              />
              <Search
                size={16}
                style={{ position: "absolute", right: 12, top: 14, color: "var(--ink-faint)" }}
              />
            </div>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600, minWidth: 140 }}>
            State
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              style={inputStyle}
            >
              <option value="">All</option>
              <option value="draft">draft</option>
              <option value="trial">trial</option>
              <option value="active">active</option>
              <option value="past_due">past_due</option>
              <option value="suspended">suspended</option>
              <option value="pending_deletion">pending_deletion</option>
            </select>
          </label>
          <Button type="button" disabled={busy} onClick={() => void load()}>
            Refresh
          </Button>
        </div>
        {message ? (
          <p style={{ margin: "10px 0 0", color: "var(--danger)", fontSize: 13 }}>{message}</p>
        ) : null}
      </Card>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        {rows.length === 0 ? (
          <p style={{ margin: 0, padding: 16, color: "var(--ink-muted)" }}>No tenants found.</p>
        ) : (
          rows.map((row, idx) => (
            <Link
              key={row.id}
              href={`/platform/tenants/${row.id}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                padding: "12px 14px",
                borderTop: idx === 0 ? "none" : "1px solid var(--line)",
                textDecoration: "none",
                color: "inherit",
                minHeight: 56,
                alignItems: "center",
              }}
            >
              <div>
                <strong>{row.name}</strong>
                <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>
                  {row.slug} · {row.plan_name || row.plan_key || "no plan"} · {row.flat_count} flats ·{" "}
                  {row.member_count} members
                </div>
              </div>
              <Badge
                tone={
                  row.state === "active" || row.state === "trial"
                    ? "success"
                    : row.state === "suspended" || row.state === "pending_deletion"
                      ? "danger"
                      : "warning"
                }
              >
                {row.state}
              </Badge>
            </Link>
          ))
        )}
      </Card>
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
  boxSizing: "border-box",
  width: "100%",
};
