"use client";

import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Download, Trash2, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconBadge } from "@/components/ui/Icon";
import { downloadCsv, toCsv } from "@/lib/csv";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

type ExportBundle = {
  exported_at: string;
  tenant: { name: string; slug: string; state: string };
  flats: { block?: string | null; number: string; floor?: number | null }[];
  memberships: {
    user_id: string;
    flat_number?: string | null;
    status: string;
    roles: string[];
  }[];
  ledger: {
    flat_number?: string | null;
    entry_type: string;
    amount_paise: number;
    ref?: string | null;
    note?: string | null;
    created_at: string;
  }[];
  balances: { flat_number: string; balance_paise: number }[];
  visitors: unknown[];
  requests: unknown[];
  notices: unknown[];
};

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function TenantDataPanel({
  tenantId,
  tenantState,
  recoverableUntil,
}: {
  tenantId: string;
  tenantState: string;
  recoverableUntil?: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [recoverReason, setRecoverReason] = useState("");
  const pending = tenantState === "pending_deletion";

  async function runExport() {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("export_tenant_v1", {
        p_tenant_id: tenantId,
      });
      if (error) throw error;
      const bundle = data as ExportBundle;
      const stamp = new Date().toISOString().slice(0, 10);
      const base = `maa-${bundle.tenant.slug || "society"}-${stamp}`;

      downloadJson(`${base}-export.json`, bundle);

      downloadCsv(
        `${base}-flats.csv`,
        toCsv(
          ["block", "number", "floor"],
          (bundle.flats || []).map((f) => [f.block || "", f.number, f.floor ?? ""]),
        ),
      );

      downloadCsv(
        `${base}-balances.csv`,
        toCsv(
          ["flat_number", "balance_rupees", "balance_paise"],
          (bundle.balances || []).map((b) => [
            b.flat_number,
            (b.balance_paise / 100).toFixed(2),
            b.balance_paise,
          ]),
        ),
      );

      downloadCsv(
        `${base}-ledger.csv`,
        toCsv(
          ["created_at", "flat_number", "entry_type", "amount_paise", "ref", "note"],
          (bundle.ledger || []).map((r) => [
            r.created_at,
            r.flat_number || "",
            r.entry_type,
            r.amount_paise,
            r.ref || "",
            r.note || "",
          ]),
        ),
      );

      setMessage(
        `Exported JSON + flats/balances/ledger CSV (${bundle.flats?.length || 0} flats, ${bundle.ledger?.length || 0} ledger rows).`,
      );
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function requestDeletion() {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("request_tenant_deletion_v1", {
        p_tenant_id: tenantId,
        p_reason: deleteReason,
        p_recoverable_days: 30,
      });
      if (error) throw error;
      setDeleteReason("");
      setMessage("Society marked for deletion. You can export and recover for 30 days.");
      router.refresh();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function recover() {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("recover_tenant_v1", {
        p_tenant_id: tenantId,
        p_reason: recoverReason,
      });
      if (error) throw error;
      setRecoverReason("");
      setMessage("Society recovered.");
      router.refresh();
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
          <IconBadge icon={Download} size={36} />
          <div>
            <strong style={{ display: "block" }}>Export society data</strong>
            <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
              Full JSON plus flats, balances, and ledger CSV. Available anytime, including during
              deletion window.
            </span>
          </div>
        </div>
        <Button type="button" icon={Download} disabled={busy} onClick={() => void runExport()}>
          {busy ? "Exporting…" : "Download export"}
        </Button>
      </Card>

      <Card style={{ padding: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <IconBadge icon={pending ? Undo2 : Trash2} size={36} />
          <div>
            <strong style={{ display: "block" }}>
              {pending ? "Deletion pending" : "Delete society"}
            </strong>
            <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
              {pending
                ? "Read-only until recovered or purge. Manage actions are blocked."
                : "Starts a 30-day recoverable window, then platform can purge."}
            </span>
          </div>
        </div>

        {pending ? (
          <div style={{ display: "grid", gap: 10, maxWidth: 480 }}>
            <Badge tone="danger">pending_deletion</Badge>
            {recoverableUntil ? (
              <p style={{ margin: 0, fontSize: 13, color: "var(--ink-muted)" }}>
                Recoverable until {new Date(recoverableUntil).toLocaleString("en-IN")}
              </p>
            ) : null}
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Reason to recover
              <input
                value={recoverReason}
                onChange={(e) => setRecoverReason(e.target.value)}
                placeholder="Keeping the society after all"
                style={inputStyle}
              />
            </label>
            <Button
              type="button"
              icon={Undo2}
              disabled={busy}
              onClick={() => void recover()}
            >
              Recover society
            </Button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10, maxWidth: 480 }}>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Reason
              <input
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Closing society / switching product"
                style={inputStyle}
              />
            </label>
            <Button
              type="button"
              variant="danger"
              icon={Trash2}
              disabled={busy}
              onClick={() => void requestDeletion()}
            >
              Request deletion
            </Button>
          </div>
        )}
      </Card>

      {message ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--ink-muted)" }}>{message}</p>
      ) : null}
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
