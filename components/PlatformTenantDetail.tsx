"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

type BillingNote = {
  invoice_ref?: string | null;
  amount_paise?: number | null;
  note?: string | null;
  paid_at?: string | null;
  next_due_at?: string | null;
  updated_at?: string | null;
};

type SupportAccess = {
  id: string;
  actor_id: string;
  reason: string;
  starts_at: string;
  ends_at: string;
};

type TenantDetail = {
  id: string;
  name: string;
  slug: string;
  state: string;
  plan_name?: string | null;
  plan_key?: string | null;
  trial_ends_at?: string | null;
  flat_count: number;
  member_count: number;
  entitlements: { key: string; value: unknown; source: string; expires_at?: string | null }[];
  billing?: BillingNote | null;
  support_access?: SupportAccess | null;
};

type AuditRow = {
  id: string;
  action: string;
  reason?: string | null;
  at: string;
};

const ACTIONS: { key: string; label: string }[] = [
  { key: "extend_trial", label: "Extend trial (+days)" },
  { key: "activate", label: "Mark active" },
  { key: "suspend", label: "Suspend" },
  { key: "reinstate", label: "Reinstate" },
  { key: "start_deletion", label: "Start deletion" },
  { key: "recover", label: "Recover from deletion" },
  { key: "purge", label: "Purge (irreversible)" },
];

export function PlatformTenantDetail({ tenantId }: { tenantId: string }) {
  const [tenant, setTenant] = useState<TenantDetail | null>(null);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [action, setAction] = useState("extend_trial");
  const [reason, setReason] = useState("");
  const [trialDays, setTrialDays] = useState("30");
  const [entKey, setEntKey] = useState("visitors");
  const [entReason, setEntReason] = useState("");
  const [supportReason, setSupportReason] = useState("");
  const [supportMins, setSupportMins] = useState("30");
  const [invoiceRef, setInvoiceRef] = useState("");
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [invoiceNote, setInvoiceNote] = useState("");
  const [invoiceReason, setInvoiceReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMessage(null);
    try {
      const supabase = createClient();
      const [{ data, error }, { data: auditData, error: auditError }] = await Promise.all([
        supabase.rpc("get_platform_tenant_v1", { p_tenant_id: tenantId }),
        supabase.rpc("list_platform_audit_v1", { p_tenant_id: tenantId, p_limit: 20 }),
      ]);
      if (error) throw error;
      if (auditError) throw auditError;
      const detail = data as TenantDetail;
      setTenant({
        ...detail,
        entitlements: Array.isArray(detail.entitlements) ? detail.entitlements : [],
        billing: detail.billing || null,
        support_access: detail.support_access || null,
      });
      if (detail.billing?.invoice_ref) setInvoiceRef(detail.billing.invoice_ref);
      if (detail.billing?.amount_paise != null) {
        setInvoiceAmount((detail.billing.amount_paise / 100).toFixed(2));
      }
      if (detail.billing?.note) setInvoiceNote(detail.billing.note);
      setAudit(Array.isArray(auditData) ? (auditData as AuditRow[]) : []);
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    }
  }, [tenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function runLifecycle() {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      if (action === "recover") {
        const { error } = await supabase.rpc("recover_tenant_v1", {
          p_tenant_id: tenantId,
          p_reason: reason,
        });
        if (error) throw error;
      } else if (action === "purge") {
        const { data, error } = await supabase.rpc("purge_tenant_v1", {
          p_tenant_id: tenantId,
          p_reason: reason,
          p_force: true,
        });
        if (error) throw error;
        const cert = (data as { certificate_id?: string } | null)?.certificate_id;
        setReason("");
        await load();
        setMessage(
          cert
            ? `Purged. Certificate ${cert.slice(0, 8)}… Ledger/flats retained.`
            : "Purged. Ledger/flats retained.",
        );
        return;
      } else {
        const { error } = await supabase.rpc("set_tenant_lifecycle_v1", {
          p_tenant_id: tenantId,
          p_action: action,
          p_reason: reason,
          p_trial_days: Number(trialDays) || 30,
        });
        if (error) throw error;
      }
      setReason("");
      await load();
      setMessage("Lifecycle updated.");
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function setEntitlement() {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("set_tenant_entitlement_v1", {
        p_tenant_id: tenantId,
        p_key: entKey.trim(),
        p_value: true,
        p_reason: entReason,
        p_expires_at: null,
      });
      if (error) throw error;
      setEntReason("");
      await load();
      setMessage("Entitlement saved.");
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function startSupport() {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("start_support_access_v1", {
        p_tenant_id: tenantId,
        p_reason: supportReason,
        p_minutes: Number(supportMins) || 30,
      });
      if (error) throw error;
      setSupportReason("");
      await load();
      setMessage("Support access started. Society admins see a banner.");
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function endSupport() {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("end_support_access_v1", {
        p_tenant_id: tenantId,
      });
      if (error) throw error;
      await load();
      setMessage("Support access ended.");
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function saveBilling() {
    setBusy(true);
    setMessage(null);
    try {
      const rupees = Number(invoiceAmount.replace(/,/g, ""));
      const paise =
        invoiceAmount.trim() === "" || Number.isNaN(rupees)
          ? null
          : Math.round(rupees * 100);
      const supabase = createClient();
      const { error } = await supabase.rpc("set_tenant_billing_note_v1", {
        p_tenant_id: tenantId,
        p_invoice_ref: invoiceRef.trim() || null,
        p_amount_paise: paise,
        p_note: invoiceNote.trim() || null,
        p_paid_at: new Date().toISOString(),
        p_next_due_at: null,
        p_reason: invoiceReason,
      });
      if (error) throw error;
      setInvoiceReason("");
      await load();
      setMessage("Billing note saved.");
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  if (!tenant && !message) {
    return <p style={{ color: "var(--ink-muted)" }}>Loading…</p>;
  }

  if (!tenant) {
    return <p style={{ color: "var(--danger)" }}>{message}</p>;
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card style={{ padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ margin: 0 }}>{tenant.name}</h2>
            <p style={{ margin: "6px 0 0", color: "var(--ink-muted)", fontSize: 14 }}>
              {tenant.slug} · {tenant.plan_name || tenant.plan_key || "no plan"} · {tenant.flat_count}{" "}
              flats · {tenant.member_count} members
            </p>
          </div>
          <Badge
            tone={
              tenant.state === "active" || tenant.state === "trial"
                ? "success"
                : tenant.state === "suspended"
                  ? "danger"
                  : "warning"
            }
          >
            {tenant.state}
          </Badge>
        </div>
        {tenant.trial_ends_at ? (
          <p style={{ margin: "12px 0 0", fontSize: 13, color: "var(--ink-muted)" }}>
            Trial ends {new Date(tenant.trial_ends_at).toLocaleString("en-IN")}
          </p>
        ) : null}
      </Card>

      <Card style={{ padding: 16 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Lifecycle</h3>
        <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--ink-muted)" }}>
          Manual only — no payment gateway. Every action needs a reason (audit).
        </p>
        <div style={{ display: "grid", gap: 10, maxWidth: 480 }}>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Action
            <select value={action} onChange={(e) => setAction(e.target.value)} style={inputStyle}>
              {ACTIONS.map((a) => (
                <option key={a.key} value={a.key}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
          {action === "extend_trial" ? (
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Extra days
              <input
                value={trialDays}
                onChange={(e) => setTrialDays(e.target.value.replace(/\D/g, "").slice(0, 3))}
                style={inputStyle}
              />
            </label>
          ) : null}
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Reason
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why this change?"
              style={inputStyle}
            />
          </label>
          <Button type="button" disabled={busy} onClick={() => void runLifecycle()}>
            Apply
          </Button>
        </div>
      </Card>

      <Card style={{ padding: 16 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Entitlement override</h3>
        <div style={{ display: "grid", gap: 10, maxWidth: 480 }}>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Feature key
            <input
              value={entKey}
              onChange={(e) => setEntKey(e.target.value)}
              placeholder="visitors"
              style={inputStyle}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Reason
            <input
              value={entReason}
              onChange={(e) => setEntReason(e.target.value)}
              placeholder="Pilot unlock"
              style={inputStyle}
            />
          </label>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => void setEntitlement()}>
            Grant override
          </Button>
        </div>
        {tenant.entitlements.length ? (
          <div style={{ marginTop: 14, display: "grid", gap: 6 }}>
            {tenant.entitlements.map((e) => (
              <div key={e.key} style={{ fontSize: 13 }}>
                <strong>{e.key}</strong> · {String(e.value)} · {e.source}
              </div>
            ))}
          </div>
        ) : (
          <p style={{ margin: "12px 0 0", fontSize: 13, color: "var(--ink-muted)" }}>
            No overrides yet.
          </p>
        )}
      </Card>

      <Card style={{ padding: 16 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Support access</h3>
        <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--ink-muted)" }}>
          Time-limited session with a required reason. Society admins see a banner until it ends.
          Platform ops already have console powers; this makes support visible and audited.
        </p>
        {tenant.support_access ? (
          <div style={{ marginBottom: 12 }}>
            <Badge tone="warning">Active until {new Date(tenant.support_access.ends_at).toLocaleString("en-IN")}</Badge>
            <p style={{ margin: "8px 0 0", fontSize: 13, color: "var(--ink-muted)" }}>
              {tenant.support_access.reason}
            </p>
            <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button type="button" variant="danger" disabled={busy} onClick={() => void endSupport()}>
                End now
              </Button>
              <a href="/home" style={{ textDecoration: "none" }}>
                <Button type="button" variant="secondary">
                  Open society app
                </Button>
              </a>
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10, maxWidth: 480 }}>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Minutes
              <input
                value={supportMins}
                onChange={(e) => setSupportMins(e.target.value.replace(/\D/g, "").slice(0, 3))}
                style={inputStyle}
              />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Reason
              <input
                value={supportReason}
                onChange={(e) => setSupportReason(e.target.value)}
                placeholder="Resident cannot join flat A101"
                style={inputStyle}
              />
            </label>
            <Button type="button" disabled={busy} onClick={() => void startSupport()}>
              Start support access
            </Button>
          </div>
        )}
      </Card>

      <Card style={{ padding: 16 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Manual invoice note</h3>
        <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--ink-muted)" }}>
          Record offline payment / invoice reference. No Razorpay.
        </p>
        {tenant.billing?.invoice_ref || tenant.billing?.note ? (
          <p style={{ margin: "0 0 12px", fontSize: 13 }}>
            Last: {tenant.billing.invoice_ref || "—"}
            {tenant.billing.amount_paise != null
              ? ` · ₹${(tenant.billing.amount_paise / 100).toFixed(2)}`
              : ""}
            {tenant.billing.updated_at
              ? ` · ${new Date(tenant.billing.updated_at).toLocaleString("en-IN")}`
              : ""}
          </p>
        ) : null}
        <div style={{ display: "grid", gap: 10, maxWidth: 480 }}>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Invoice / UTR ref
            <input
              value={invoiceRef}
              onChange={(e) => setInvoiceRef(e.target.value)}
              placeholder="INV-2026-014"
              style={inputStyle}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Amount (₹)
            <input
              value={invoiceAmount}
              onChange={(e) => setInvoiceAmount(e.target.value)}
              placeholder="4999"
              inputMode="decimal"
              style={inputStyle}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Note
            <input
              value={invoiceNote}
              onChange={(e) => setInvoiceNote(e.target.value)}
              placeholder="Bank transfer received"
              style={inputStyle}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Reason (audit)
            <input
              value={invoiceReason}
              onChange={(e) => setInvoiceReason(e.target.value)}
              placeholder="Marked paid after UPI screenshot"
              style={inputStyle}
            />
          </label>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => void saveBilling()}>
            Save billing note
          </Button>
        </div>
      </Card>

      <Card style={{ padding: 16 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Audit</h3>
        {audit.length === 0 ? (
          <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 13 }}>No entries yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {audit.map((row) => (
              <div key={row.id} style={{ fontSize: 13, borderTop: "1px solid var(--line)", paddingTop: 8 }}>
                <strong>{row.action}</strong>
                <div style={{ color: "var(--ink-muted)" }}>
                  {row.reason || "—"} · {new Date(row.at).toLocaleString("en-IN")}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {message ? <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 13 }}>{message}</p> : null}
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
