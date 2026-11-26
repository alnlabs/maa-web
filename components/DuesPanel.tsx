"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Download, IndianRupee, Plus, Receipt } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataView } from "@/components/ui/DataView";
import { Icon, IconBadge } from "@/components/ui/Icon";
import { downloadCsv, toCsv } from "@/lib/csv";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { formatPaise, parseRupeesToPaise } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";

type FlatBalance = {
  flat_id: string;
  flat_number: string;
  balance_paise: number;
};

type LedgerRow = {
  id: string;
  flat_id: string;
  flat_number?: string | null;
  entry_type: string;
  amount_paise: number;
  ref?: string | null;
  note?: string | null;
  created_at: string;
  reverses_id?: string | null;
};

type Summary = {
  balance_paise: number;
  flats: FlatBalance[];
};

export function DuesPanel({
  tenantId,
  flatId,
  canManage,
}: {
  tenantId: string;
  flatId: string | null;
  canManage: boolean;
}) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [rows, setRows] = useState<LedgerRow[]>([]);
  const [state, setState] = useState<"loading" | "empty" | "error" | "success">("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [mode, setMode] = useState<"payment" | "charge">("payment");
  const [amount, setAmount] = useState("");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [selectedFlatId, setSelectedFlatId] = useState<string | null>(flatId);
  const [flats, setFlats] = useState<{ id: string; number: string }[]>([]);

  const load = useCallback(async () => {
    setState("loading");
    setError(null);
    try {
      const supabase = createClient();
      const scopeFlat = canManage ? null : flatId;
      const [{ data: summaryData, error: summaryError }, { data: ledgerData, error: ledgerError }] =
        await Promise.all([
          supabase.rpc("get_dues_summary_v1", {
            p_tenant_id: tenantId,
            p_flat_id: scopeFlat,
          }),
          supabase.rpc("list_dues_ledger_v1", {
            p_tenant_id: tenantId,
            p_flat_id: scopeFlat,
            p_limit: 50,
          }),
        ]);
      if (summaryError) throw summaryError;
      if (ledgerError) throw ledgerError;

      const nextSummary = summaryData as Summary;
      setSummary(nextSummary);
      const list = Array.isArray(ledgerData) ? (ledgerData as LedgerRow[]) : [];
      setRows(list);
      setState(list.length || nextSummary?.balance_paise ? "success" : "empty");
    } catch (err) {
      setError(errorMessage(mapRpcError(err)));
      setState("error");
    }
  }, [tenantId, flatId, canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("list_flats_v1", { p_tenant_id: tenantId });
        if (cancelled || !Array.isArray(data)) return;
        setFlats(
          (data as { id: string; number: string }[]).map((f) => ({
            id: f.id,
            number: f.number,
          })),
        );
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canManage, tenantId]);

  useEffect(() => {
    if (flatId) setSelectedFlatId(flatId);
  }, [flatId]);

  const balanceLabel = useMemo(() => {
    const balance = summary?.balance_paise ?? 0;
    if (balance > 0) return `Due ${formatPaise(balance)}`;
    if (balance < 0) return `Credit ${formatPaise(Math.abs(balance))}`;
    return formatPaise(0);
  }, [summary]);

  async function submitEntry() {
    const targetFlat = selectedFlatId || flatId;
    if (!targetFlat) {
      setMessage("Pick a flat.");
      return;
    }
    const paise = parseRupeesToPaise(amount);
    if (paise == null) {
      setMessage("Enter a valid amount in rupees (e.g. 1500 or 1500.50).");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const rpc = mode === "payment" ? "record_dues_payment_v1" : "post_dues_charge_v1";
      const { error: rpcError } = await supabase.rpc(rpc, {
        p_tenant_id: tenantId,
        p_flat_id: targetFlat,
        p_amount_paise: paise,
        p_ref: ref.trim() || null,
        p_note: note.trim() || null,
        p_idempotency_key: crypto.randomUUID(),
      });
      if (rpcError) throw rpcError;
      setAmount("");
      setRef("");
      setNote("");
      await load();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  async function reverse(entryId: string) {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("reverse_dues_entry_v1", {
        p_tenant_id: tenantId,
        p_entry_id: entryId,
        p_note: "Corrected entry",
        p_idempotency_key: crypto.randomUUID(),
      });
      if (rpcError) throw rpcError;
      await load();
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  function exportBalances() {
    const flats = summary?.flats || [];
    const csv = toCsv(
      ["flat_number", "balance_rupees", "balance_paise"],
      flats.map((f) => [
        f.flat_number,
        (f.balance_paise / 100).toFixed(2),
        f.balance_paise,
      ]),
    );
    downloadCsv(`dues-balances-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  }

  async function exportLedger() {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("list_dues_ledger_v1", {
        p_tenant_id: tenantId,
        p_flat_id: canManage ? null : flatId,
        p_limit: canManage ? 5000 : 100,
      });
      if (rpcError) throw rpcError;
      const list = Array.isArray(data) ? (data as LedgerRow[]) : [];
      const csv = toCsv(
        ["created_at", "flat_number", "entry_type", "amount_rupees", "amount_paise", "ref", "note", "id"],
        list.map((r) => [
          r.created_at,
          r.flat_number || "",
          r.entry_type,
          (r.amount_paise / 100).toFixed(2),
          r.amount_paise,
          r.ref || "",
          r.note || "",
          r.id,
        ]),
      );
      downloadCsv(`dues-ledger-${new Date().toISOString().slice(0, 10)}.csv`, csv);
      setMessage(`Exported ${list.length} ledger row${list.length === 1 ? "" : "s"}.`);
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card style={{ padding: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <IconBadge icon={IndianRupee} size={44} />
          <div>
            <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>Balance</div>
            <strong style={{ fontSize: 24 }}>{balanceLabel}</strong>
          </div>
        </div>
        {summary?.flats?.length ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            {summary.flats
              .filter((f) => f.balance_paise !== 0)
              .slice(0, 12)
              .map((f) => (
                <Badge key={f.flat_id} tone={f.balance_paise > 0 ? "warning" : "success"}>
                  {f.flat_number}: {formatPaise(f.balance_paise)}
                </Badge>
              ))}
          </div>
        ) : null}
      </Card>

      {canManage ? (
        <Card style={{ padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <IconBadge icon={Download} size={36} />
            <div>
              <strong style={{ display: "block" }}>Export CSV</strong>
              <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                Flat balances and ledger for spreadsheets / WhatsApp follow-up
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button
              type="button"
              variant="secondary"
              icon={Download}
              disabled={busy || !(summary?.flats?.length)}
              onClick={exportBalances}
            >
              Balances
            </Button>
            <Button
              type="button"
              variant="secondary"
              icon={Download}
              disabled={busy}
              onClick={() => void exportLedger()}
            >
              Ledger
            </Button>
          </div>
        </Card>
      ) : null}

      {canManage ? (
        <Card style={{ padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <IconBadge icon={Plus} size={36} />
            <div>
              <strong style={{ display: "block" }}>
                {mode === "payment" ? "Record payment" : "Post charge"}
              </strong>
              <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                Amounts are stored in paise. Corrections use a reversing entry.
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <Button
              type="button"
              variant={mode === "payment" ? "primary" : "secondary"}
              onClick={() => setMode("payment")}
            >
              Payment
            </Button>
            <Button
              type="button"
              variant={mode === "charge" ? "primary" : "secondary"}
              onClick={() => setMode("charge")}
            >
              Charge
            </Button>
          </div>
          <div style={{ display: "grid", gap: 10, maxWidth: 480 }}>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Flat
              <select
                value={selectedFlatId || ""}
                onChange={(e) => setSelectedFlatId(e.target.value || null)}
                style={inputStyle}
              >
                <option value="">Select flat</option>
                {flats.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.number}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Amount (₹)
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1500.00"
                inputMode="decimal"
                style={inputStyle}
              />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Reference (optional)
              <input
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                placeholder="UPI / receipt no."
                style={inputStyle}
              />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
              Note (optional)
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Maintenance Mar 2026"
                style={inputStyle}
              />
            </label>
            <Button type="button" icon={Receipt} disabled={busy} onClick={() => void submitEntry()}>
              {mode === "payment" ? "Save payment" : "Post charge"}
            </Button>
            {message ? (
              <p style={{ margin: 0, color: "var(--danger)", fontSize: 13 }}>{message}</p>
            ) : null}
          </div>
        </Card>
      ) : null}

      <DataView
        state={state}
        emptyIcon={IndianRupee}
        emptyTitle="No dues yet"
        emptyBody={
          canManage
            ? "Post a charge or record a payment to start the ledger."
            : "Payments and receipts for your flat will show here."
        }
        emptyActionLabel="Refresh"
        onEmptyAction={() => void load()}
        errorMessage={error || undefined}
        onRetry={() => void load()}
      >
        <Card style={{ padding: 0, overflow: "hidden" }}>
          {rows.map((row, idx) => {
            const alreadyReversed = rows.some((r) => r.reverses_id === row.id);
            return (
              <div
                key={row.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  alignItems: "center",
                  padding: "12px 14px",
                  borderTop: idx === 0 ? "none" : "1px solid var(--line)",
                  minHeight: 56,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <Icon icon={Receipt} size="sm" style={{ color: "var(--brand-strong)" }} />
                    <strong style={{ fontSize: 14, textTransform: "capitalize" }}>
                      {row.entry_type}
                    </strong>
                    <Badge tone={row.amount_paise > 0 ? "warning" : "success"}>
                      {formatPaise(row.amount_paise)}
                    </Badge>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>
                    {[
                      row.flat_number ? `Flat ${row.flat_number}` : null,
                      row.ref,
                      row.note,
                      new Date(row.created_at).toLocaleString("en-IN"),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                  <Link href={`/dues/receipt/${row.id}`}>
                    <Button type="button" variant="secondary">
                      Receipt
                    </Button>
                  </Link>
                  {canManage && row.entry_type !== "reversal" && !alreadyReversed ? (
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void reverse(row.id)}
                    >
                      Reverse
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </Card>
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
