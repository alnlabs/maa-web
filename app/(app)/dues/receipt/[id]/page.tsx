import Link from "next/link";
import { Receipt } from "lucide-react";
import { PrintButton } from "@/components/PrintButton";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { COMPANY, PRODUCT, societyTitle } from "@/lib/brand";
import { loadMyContext } from "@/lib/context";
import { formatPaise } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

const ENTRY_LABELS: Record<string, string> = {
  charge: "Charge",
  payment: "Payment received",
  reversal: "Reversal",
  adjustment: "Adjustment",
};

export default async function DuesReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;

  if (!tenantId) {
    return (
      <Page>
        <p className="page-lead">Sign in to view this receipt.</p>
      </Page>
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_dues_receipt_v1", {
    p_tenant_id: tenantId,
    p_entry_id: id,
  });

  if (error || !data) {
    return (
      <Page>
        <h1 className="page-title">Receipt</h1>
        <p className="page-lead">This receipt is not available.</p>
        <Link href="/dues">Back to dues</Link>
      </Page>
    );
  }

  const receipt = data as {
    id: string;
    tenant_name: string;
    flat_number: string;
    entry_type: string;
    amount_paise: number;
    ref?: string | null;
    note?: string | null;
    created_at: string;
    balance_paise: number;
  };

  const typeLabel = ENTRY_LABELS[receipt.entry_type] || receipt.entry_type;
  const when = new Date(receipt.created_at);

  return (
    <Page>
      <div className="no-print">
        <PageHeader
          crumbs={[{ href: "/dues", label: "Dues" }, { label: "Receipt" }]}
          title="Receipt"
          lead="Print or Save as PDF from your browser"
          icon={Receipt}
          actions={<PrintButton />}
        />
      </div>

      <article className="receipt-sheet">
        <header className="receipt-head">
          <div>
            <p className="receipt-eyebrow">Payment receipt</p>
            <h2 className="receipt-society">{societyTitle(receipt.tenant_name)}</h2>
            {context?.tenant?.profile?.address ? (
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--ink-muted)" }}>
                {context.tenant.profile.address}
              </p>
            ) : null}
            {(context?.tenant?.profile?.phone || context?.tenant?.profile?.email) ? (
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--ink-faint)" }}>
                {[context.tenant.profile.phone, context.tenant.profile.email]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </div>
          <div className="receipt-meta">
            <div>
              <span>Date</span>
              <strong>
                {when.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </strong>
            </div>
            <div>
              <span>Time</span>
              <strong>
                {when.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </strong>
            </div>
            <div>
              <span>Receipt</span>
              <strong className="receipt-id">{receipt.id.slice(0, 8).toUpperCase()}</strong>
            </div>
          </div>
        </header>

        <div className="receipt-amount-block">
          <p className="receipt-amount-label">{typeLabel}</p>
          <p className="receipt-amount">{formatPaise(Math.abs(receipt.amount_paise))}</p>
          <p className="receipt-amount-hint">
            {receipt.amount_paise < 0
              ? "Credited to flat account"
              : "Debited to flat account"}
          </p>
        </div>

        <dl className="receipt-rows">
          <div>
            <dt>Flat</dt>
            <dd>{receipt.flat_number || "—"}</dd>
          </div>
          <div>
            <dt>Reference</dt>
            <dd>{receipt.ref || "—"}</dd>
          </div>
          <div>
            <dt>Note</dt>
            <dd>{receipt.note || "—"}</dd>
          </div>
          <div>
            <dt>Balance after</dt>
            <dd>{formatPaise(receipt.balance_paise)}</dd>
          </div>
        </dl>

        <footer className="receipt-foot">
          <p>
            Issued by {societyTitle(receipt.tenant_name)}. Keep this for your records.
          </p>
          <p>
            {PRODUCT.short} · {COMPANY.credit}
          </p>
        </footer>
      </article>
    </Page>
  );
}
