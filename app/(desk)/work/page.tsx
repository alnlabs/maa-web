import { Briefcase } from "lucide-react";
import { RequestsPanel } from "@/components/RequestsPanel";
import { IconBadge } from "@/components/ui/Icon";
import { Page } from "@/components/layout/Page";
import { loadMyContext } from "@/lib/context";

export default async function WorkPage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;

  if (!tenantId) {
    return (
      <Page>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <IconBadge icon={Briefcase} size={48} />
          <h1 className="page-title" style={{ margin: 0 }}>
            My work
          </h1>
        </div>
        <p className="page-lead">No society linked to this staff account.</p>
      </Page>
    );
  }

  return (
    <Page width="wide">
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <IconBadge icon={Briefcase} size={48} />
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>
            My work
          </h1>
          <p className="page-lead" style={{ margin: "4px 0 0" }}>
            Assigned and open society requests
          </p>
        </div>
      </div>
      <RequestsPanel tenantId={tenantId} canManageOffice />
    </Page>
  );
}
