import { Shield } from "lucide-react";
import { GateDeskPanel } from "@/components/GateDeskPanel";
import { IconBadge } from "@/components/ui/Icon";
import { Page } from "@/components/layout/Page";
import { loadMyContext } from "@/lib/context";

export default async function GatePage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;

  if (!tenantId) {
    return (
      <Page>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <IconBadge icon={Shield} size={48} />
          <h1 className="page-title" style={{ margin: 0 }}>
            Gate
          </h1>
        </div>
        <p className="page-lead">No society linked to this gate account.</p>
      </Page>
    );
  }

  return (
    <Page width="wide">
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <IconBadge icon={Shield} size={48} />
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>
            Gate
          </h1>
          <p className="page-lead" style={{ margin: "4px 0 0" }}>
            {context?.tenant?.name || "Expecting · Waiting · Inside"}
          </p>
        </div>
      </div>
      <GateDeskPanel tenantId={tenantId} />
    </Page>
  );
}
