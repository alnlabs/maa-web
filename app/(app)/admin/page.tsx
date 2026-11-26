import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Circle,
  ClipboardList,
  Database,
  DoorOpen,
  IndianRupee,
  ListChecks,
  Settings2,
  Shield,
  Type,
  UserPlus,
  UserRound,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Icon, IconBadge } from "@/components/ui/Icon";
import { ImportFlatsPanel } from "@/components/ImportFlatsPanel";
import { InvitesPanel } from "@/components/InvitesPanel";
import { Page, Section } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { loadMyContext } from "@/lib/context";
import { formatPaise } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

const CHECKLIST: { key: string; label: string; icon: typeof Building2 }[] = [
  { key: "flats_added", label: "Flats added", icon: Building2 },
  { key: "residents_invited", label: "Residents invited", icon: UserPlus },
  { key: "guard_added", label: "Guard added", icon: Shield },
  { key: "first_notice", label: "First notice posted", icon: ListChecks },
  { key: "first_visitor", label: "First visitor tested", icon: DoorOpen },
];

export default async function AdminLandingPage() {
  const context = await loadMyContext();
  const settings = (context?.tenant?.settings || {}) as Record<string, unknown>;
  const checklist = (settings.checklist || {}) as Record<string, boolean>;
  const preset = typeof settings.preset === "string" ? settings.preset : null;
  const tenantId = context?.active_tenant_id;

  let flatCount = 0;
  let board = {
    pending_joins: 0,
    open_requests: 0,
    waiting_visitors: 0,
    unpaid_flats: 0,
    unpaid_dues_paise: 0,
    recent_notices: 0,
  };
  if (tenantId) {
    const supabase = await createClient();
    const [{ data }, { data: summary }] = await Promise.all([
      supabase.rpc("list_flats_v1", { p_tenant_id: tenantId }),
      supabase.rpc("get_manage_summary_v1", { p_tenant_id: tenantId }),
    ]);
    flatCount = Array.isArray(data) ? data.length : 0;
    if (summary && typeof summary === "object") {
      board = { ...board, ...(summary as typeof board) };
    }
  }

  if (!tenantId) {
    return (
      <Page>
        <PageHeader
          crumbs={[{ href: "/home", label: "Home" }, { label: "Admin" }]}
          title="Admin"
          icon={Settings2}
        />
        <Card>
          <p style={{ margin: 0, fontSize: "1.0625rem" }}>No society linked to this account yet.</p>
          <p style={{ margin: "12px 0 0" }}>
            <Link href="/create-society" style={{ fontWeight: 700, color: "var(--brand-strong)" }}>
              Create society →
            </Link>
          </p>
        </Card>
      </Page>
    );
  }

  return (
    <Page width="wide">
      <PageHeader
        crumbs={[{ href: "/home", label: "Home" }, { label: "Admin" }]}
        title="Admin"
        lead={`${context?.tenant?.name || ""}${preset ? ` · ${preset.replaceAll("_", " ")}` : ""} · ${flatCount} flats`}
        icon={Settings2}
      />

      <Section title="Task board">
        <div
          style={{
            display: "grid",
            gap: 12,
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          }}
        >
          <TaskCard
            href="/admin/flats"
            icon={UserPlus}
            label="Pending invites"
            count={board.pending_joins}
          />
          <TaskCard
            href="/requests"
            icon={ClipboardList}
            label="Open requests"
            count={board.open_requests}
          />
          <TaskCard
            href="/visitors"
            icon={Users}
            label="Waiting visitors"
            count={board.waiting_visitors}
          />
          <TaskCard
            href="/admin/dues"
            icon={IndianRupee}
            label="Flats with dues"
            count={board.unpaid_flats}
            detail={board.unpaid_dues_paise > 0 ? formatPaise(board.unpaid_dues_paise) : undefined}
          />
          <TaskCard
            href="/notices"
            icon={ListChecks}
            label="Notices (7d)"
            count={board.recent_notices}
          />
        </div>
      </Section>

      <div className="manage-grid">
        <Section title="Go-live checklist">
          <Card style={{ padding: 12, display: "grid", gap: 0 }}>
            {CHECKLIST.map((item, idx) => {
              const done = Boolean(checklist[item.key]);
              return (
                <div
                  key={item.key}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    minHeight: 44,
                    padding: "6px 4px",
                    borderTop: idx === 0 ? "none" : "1px solid var(--line)",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 10, fontWeight: 600, fontSize: 14 }}>
                    <Icon
                      icon={item.icon}
                      size="sm"
                      style={{ color: done ? "var(--brand-strong)" : "var(--ink-faint)" }}
                    />
                    {item.label}
                  </span>
                  <Badge tone={done ? "success" : "neutral"} icon={done ? CheckCircle2 : Circle}>
                    {done ? "Done" : "To do"}
                  </Badge>
                </div>
              );
            })}
          </Card>
        </Section>

        <div className="manage-tools">
          <Card style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <IconBadge icon={Settings2} size={36} />
              <h2 style={{ margin: 0, fontSize: 17 }}>Society settings</h2>
            </div>
            <p style={{ margin: "0 0 12px", color: "var(--ink-muted)", fontSize: 13, lineHeight: 1.4 }}>
              Name, address, and office contact for receipts and invites.
            </p>
            <Link
              href="/admin/settings"
              style={{
                fontWeight: 700,
                color: "var(--brand-strong)",
                fontSize: 14,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Edit society profile
              <Icon icon={ArrowRight} size="sm" />
            </Link>
          </Card>
          <Card style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <IconBadge icon={UserRound} size={36} />
              <h2 style={{ margin: 0, fontSize: 17 }}>People</h2>
            </div>
            <p style={{ margin: "0 0 12px", color: "var(--ink-muted)", fontSize: 13, lineHeight: 1.4 }}>
              Residents and office users — invite admin, committee, or staff (no flat).
            </p>
            <Link
              href="/admin/people"
              style={{
                fontWeight: 700,
                color: "var(--brand-strong)",
                fontSize: 14,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Open people
              <Icon icon={ArrowRight} size="sm" />
            </Link>
          </Card>
          <Card style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <IconBadge icon={Building2} size={36} />
              <h2 style={{ margin: 0, fontSize: 17 }}>Flat status</h2>
            </div>
            <p style={{ margin: "0 0 12px", color: "var(--ink-muted)", fontSize: 13, lineHeight: 1.4 }}>
              See who is not invited, pending, or already joined — then invite from there.
            </p>
            <Link
              href="/admin/flats"
              style={{
                fontWeight: 700,
                color: "var(--brand-strong)",
                fontSize: 14,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Open flat status
              <Icon icon={ArrowRight} size="sm" />
            </Link>
          </Card>
          <Card style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <IconBadge icon={IndianRupee} size={36} />
              <h2 style={{ margin: 0, fontSize: 17 }}>Society dues</h2>
            </div>
            <p style={{ margin: "0 0 12px", color: "var(--ink-muted)", fontSize: 13, lineHeight: 1.4 }}>
              Post charges, record payments, and reverse mistakes — all in paise.
            </p>
            <Link
              href="/admin/dues"
              style={{
                fontWeight: 700,
                color: "var(--brand-strong)",
                fontSize: 14,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Open society dues
              <Icon icon={ArrowRight} size="sm" />
            </Link>
          </Card>
          <Card style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <IconBadge icon={Shield} size={36} />
              <h2 style={{ margin: 0, fontSize: 17 }}>Gate guards</h2>
            </div>
            <p style={{ margin: "0 0 12px", color: "var(--ink-muted)", fontSize: 13, lineHeight: 1.4 }}>
              Create PIN accounts for the desk. Guards sign in at /gate/login with the society code.
            </p>
            <Link
              href="/admin/guards"
              style={{
                fontWeight: 700,
                color: "var(--brand-strong)",
                fontSize: 14,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Manage guards
              <Icon icon={ArrowRight} size="sm" />
            </Link>
          </Card>
          <Card style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <IconBadge icon={Type} size={36} />
              <h2 style={{ margin: 0, fontSize: 17 }}>Wordings</h2>
            </div>
            <p style={{ margin: "0 0 12px", color: "var(--ink-muted)", fontSize: 13, lineHeight: 1.4 }}>
              Rename menus, buttons and empty states for your society.
            </p>
            <Link
              href="/admin/wordings"
              style={{
                fontWeight: 700,
                color: "var(--brand-strong)",
                fontSize: 14,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Edit wordings
              <Icon icon={ArrowRight} size="sm" />
            </Link>
          </Card>
          <Card style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <IconBadge icon={Database} size={36} />
              <h2 style={{ margin: 0, fontSize: 17 }}>Data & deletion</h2>
            </div>
            <p style={{ margin: "0 0 12px", color: "var(--ink-muted)", fontSize: 13, lineHeight: 1.4 }}>
              Download a full export, or start a 30-day recoverable deletion.
            </p>
            <Link
              href="/admin/data"
              style={{
                fontWeight: 700,
                color: "var(--brand-strong)",
                fontSize: 14,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Open data tools
              <Icon icon={ArrowRight} size="sm" />
            </Link>
          </Card>
          <ImportFlatsPanel tenantId={tenantId} />
          <InvitesPanel tenantId={tenantId} />
        </div>
      </div>
    </Page>
  );
}

function TaskCard({
  href,
  icon,
  label,
  count,
  detail,
}: {
  href: string;
  icon: typeof Users;
  label: string;
  count: number;
  detail?: string;
}) {
  return (
    <Link href={href} style={{ textDecoration: "none", color: "inherit" }}>
      <Card style={{ padding: 14, minHeight: 96 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <Icon icon={icon} size="sm" style={{ color: "var(--brand-strong)" }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-muted)" }}>{label}</span>
        </div>
        <strong style={{ fontSize: 28, lineHeight: 1 }}>{count}</strong>
        {detail ? (
          <div style={{ marginTop: 6, fontSize: 12, color: "var(--ink-muted)" }}>{detail}</div>
        ) : null}
      </Card>
    </Link>
  );
}
