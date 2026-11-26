import { IndianRupee } from "lucide-react";
import { canUseHint } from "@society/contract";
import { DuesPanel } from "@/components/DuesPanel";
import { IconBadge } from "@/components/ui/Icon";
import { Page } from "@/components/layout/Page";
import { loadMyContext } from "@/lib/context";

export default async function DuesPage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;
  const membership =
    context?.memberships.find((m) => m.tenant_id === tenantId) || context?.memberships[0];
  const canManage = Boolean(context && canUseHint(context, "dues", "manage"));

  if (!tenantId) {
    return (
      <Page>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <IconBadge icon={IndianRupee} size={48} />
          <h1 className="page-title" style={{ margin: 0 }}>
            Dues
          </h1>
        </div>
        <p className="page-lead">Join or create a society to view dues.</p>
      </Page>
    );
  }

  return (
    <Page width="wide">
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <IconBadge icon={IndianRupee} size={48} />
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>
            Dues
          </h1>
          <p className="page-lead" style={{ margin: "4px 0 0" }}>
            {membership?.flat_number
              ? `Flat ${membership.flat_number}`
              : canManage
                ? "Society ledger"
                : "Your flat balance"}
          </p>
        </div>
      </div>
      <DuesPanel
        tenantId={tenantId}
        flatId={membership?.flat_id ?? null}
        canManage={canManage}
      />
    </Page>
  );
}
