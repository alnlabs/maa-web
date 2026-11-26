import { Users } from "lucide-react";
import { VisitorsPanel } from "@/components/VisitorsPanel";
import { IconBadge } from "@/components/ui/Icon";
import { Page } from "@/components/layout/Page";
import { loadMyContext } from "@/lib/context";

export default async function VisitorsPage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;
  const membership =
    context?.memberships.find((m) => m.tenant_id === tenantId) || context?.memberships[0];
  const flatId = membership?.flat_id ?? null;

  if (!tenantId) {
    return (
      <Page>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <IconBadge icon={Users} size={48} />
          <h1 className="page-title" style={{ margin: 0 }}>
            Visitors
          </h1>
        </div>
        <p className="page-lead">Join or create a society to manage visitor passes.</p>
      </Page>
    );
  }

  return (
    <Page width="wide">
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <IconBadge icon={Users} size={48} />
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>
            Visitors
          </h1>
          <p className="page-lead" style={{ margin: "4px 0 0" }}>
            {membership?.flat_number
              ? `Flat ${membership.flat_number}`
              : "Create a pass or approve walk-ins"}
          </p>
        </div>
      </div>
      <VisitorsPanel tenantId={tenantId} flatId={flatId} />
    </Page>
  );
}
