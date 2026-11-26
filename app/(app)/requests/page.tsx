import { ClipboardList } from "lucide-react";
import { canUseHint } from "@society/contract";
import { RequestsPanel } from "@/components/RequestsPanel";
import { IconBadge } from "@/components/ui/Icon";
import { Page } from "@/components/layout/Page";
import { loadMyContext } from "@/lib/context";

export default async function RequestsPage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;
  const roles =
    context?.memberships.find((m) => m.tenant_id === tenantId)?.roles ||
    context?.memberships[0]?.roles ||
    [];
  const canManageOffice = Boolean(
    context?.is_platform_admin || roles.includes("admin") || roles.includes("staff"),
  );

  if (!tenantId) {
    return (
      <Page>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <IconBadge icon={ClipboardList} size={48} />
          <h1 className="page-title" style={{ margin: 0 }}>
            Requests
          </h1>
        </div>
        <p className="page-lead">Join or create a society to raise requests.</p>
      </Page>
    );
  }

  return (
    <Page width="wide">
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <IconBadge icon={ClipboardList} size={48} />
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>
            Requests
          </h1>
          <p className="page-lead" style={{ margin: "4px 0 0" }}>
            {canUseHint(context!, "requests", "manage")
              ? "Raise and follow society help requests"
              : "View requests"}
          </p>
        </div>
      </div>
      <RequestsPanel tenantId={tenantId} canManageOffice={canManageOffice} />
    </Page>
  );
}
