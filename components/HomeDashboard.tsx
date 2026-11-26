"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Bell,
  ClipboardList,
  IndianRupee,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { EnableVisitorAlerts } from "@/components/EnableVisitorAlerts";
import { VisitorApprovalSheet } from "@/components/VisitorApprovalSheet";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon, IconBadge } from "@/components/ui/Icon";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { formatPaise } from "@/lib/money";
import type { HomeSummary, PendingVisitor } from "@/lib/homeSummary";
import { createClient } from "@/lib/supabase/client";
import { useVisitorPendingRealtime } from "@/lib/visitorRealtime";

export type ShortcutIconName = "user-plus" | "clipboard-list" | "bell" | "indian-rupee";

const SHORTCUT_ICONS: Record<ShortcutIconName, LucideIcon> = {
  "user-plus": UserPlus,
  "clipboard-list": ClipboardList,
  bell: Bell,
  "indian-rupee": IndianRupee,
};

type Shortcut = {
  href: string;
  label: string;
  icon: ShortcutIconName;
};

export function HomeDashboard({
  tenantId,
  societyName,
  flatLabel,
  shortcuts,
}: {
  tenantId: string;
  societyName: string;
  flatLabel: string | null;
  shortcuts: Shortcut[];
}) {
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeVisitor, setActiveVisitor] = useState<PendingVisitor | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("get_home_summary_v1", {
        p_tenant_id: tenantId,
      });
      if (rpcError) throw rpcError;
      const next = data as HomeSummary;
      setSummary({
        ...next,
        pending_visitors: Array.isArray(next.pending_visitors) ? next.pending_visitors : [],
        recent: Array.isArray(next.recent) ? next.recent : [],
      });
    } catch (err) {
      setError(errorMessage(mapRpcError(err)));
    }
  }, [tenantId]);

  useEffect(() => {
    void load();
    // Slow poll as fallback if realtime drops
    const timer = window.setInterval(() => void load(), 60000);
    return () => window.clearInterval(timer);
  }, [load]);

  useVisitorPendingRealtime({
    tenantId,
    onPendingChange: () => {
      void load();
    },
  });

  useEffect(() => {
    if (!summary?.pending_visitors?.length) {
      setActiveVisitor(null);
      return;
    }
    const next = summary.pending_visitors.find((v) => !dismissed.has(v.id));
    setActiveVisitor(next || null);
  }, [summary, dismissed]);

  const pendingCount = summary?.pending_visitor_count || 0;
  const unpaid = summary?.unpaid_dues_paise || 0;
  const unread = summary?.unread_notices || 0;
  const openRequests = summary?.open_requests || 0;
  const hasAttention = pendingCount > 0 || unpaid > 0 || unread > 0 || openRequests > 0;

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <IconBadge icon={Users} size={48} />
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>
            Home
          </h1>
          <p className="page-lead" style={{ margin: "4px 0 0" }}>
            {societyName}
            {flatLabel ? ` · Flat ${flatLabel}` : ""}
          </p>
        </div>
      </div>

      <EnableVisitorAlerts tenantId={tenantId} />

      <div className="dashboard-grid">
        <Card
          style={{
            background: hasAttention ? "rgba(217, 119, 6, 0.1)" : "rgba(5,150,105,0.1)",
            borderColor: "transparent",
            minHeight: "10rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon
              icon={Users}
              size="sm"
              style={{ color: hasAttention ? "var(--warning)" : "var(--brand-strong)" }}
            />
            <p
              style={{
                margin: 0,
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: hasAttention ? "var(--warning)" : "var(--brand-strong)",
              }}
            >
              Attention
            </p>
          </div>

          {error ? (
            <p style={{ margin: "12px 0 0", color: "var(--danger)" }}>{error}</p>
          ) : !summary ? (
            <p style={{ margin: "12px 0 0", color: "var(--ink-muted)" }}>Checking…</p>
          ) : !hasAttention ? (
            <p style={{ margin: "12px 0 0", color: "var(--ink-muted)", fontSize: "1.0625rem" }}>
              All clear — nothing needs you right now.
            </p>
          ) : (
            <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
              {pendingCount > 0 ? (
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                  <span style={{ fontWeight: 600 }}>
                    {pendingCount} visitor{pendingCount === 1 ? "" : "s"} waiting
                  </span>
                  <Button
                    type="button"
                    onClick={() => {
                      const next = summary.pending_visitors.find((v) => !dismissed.has(v.id));
                      if (next) setActiveVisitor(next);
                    }}
                  >
                    Review
                  </Button>
                </div>
              ) : null}
              {unpaid > 0 ? (
                <Link href="/dues" style={{ fontWeight: 600, color: "var(--ink)" }}>
                  Dues due {formatPaise(unpaid)} →
                </Link>
              ) : null}
              {unread > 0 ? (
                <Link href="/notices" style={{ fontWeight: 600, color: "var(--ink)" }}>
                  {unread} unread notice{unread === 1 ? "" : "s"} →
                </Link>
              ) : null}
              {openRequests > 0 ? (
                <Link href="/requests" style={{ fontWeight: 600, color: "var(--ink)" }}>
                  {openRequests} open request{openRequests === 1 ? "" : "s"} →
                </Link>
              ) : null}
            </div>
          )}
        </Card>

        <Card style={{ minHeight: "10rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon icon={Activity} size="sm" style={{ color: "var(--ink-muted)" }} />
            <p style={{ margin: 0, fontSize: "0.8125rem", fontWeight: 700, color: "var(--ink-muted)" }}>
              Recent
            </p>
          </div>
          {!summary?.recent?.length ? (
            <p style={{ margin: "12px 0 0", color: "var(--ink-muted)", fontSize: "1.0625rem" }}>
              Activity will show as people use visitors, requests, and notices.
            </p>
          ) : (
            <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
              {summary.recent.slice(0, 5).map((item) => (
                <div
                  key={`${item.kind}-${item.id}`}
                  style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis" }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                      {item.kind}
                      {item.detail ? ` · ${item.detail}` : ""}
                    </div>
                  </div>
                  <Badge tone="neutral">
                    {new Date(item.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="shortcut-grid">
        {shortcuts.map((item) => (
          <Link key={item.label} href={item.href}>
            <Card
              className="shortcut-tile"
              style={{ minHeight: "8.5rem", display: "grid", alignContent: "space-between", gap: 12 }}
            >
              <IconBadge icon={SHORTCUT_ICONS[item.icon]} size={40} />
              <strong style={{ fontSize: "1.125rem" }}>{item.label}</strong>
            </Card>
          </Link>
        ))}
      </div>

      {activeVisitor ? (
        <VisitorApprovalSheet
          tenantId={tenantId}
          visitor={activeVisitor}
          onDone={(decision) => {
            if (decision === "dismiss") {
              setDismissed((prev) => new Set(prev).add(activeVisitor.id));
            }
            setActiveVisitor(null);
            void load();
          }}
        />
      ) : null}
    </>
  );
}
