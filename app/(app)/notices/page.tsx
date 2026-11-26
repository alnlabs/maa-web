import { Bell } from "lucide-react";
import { canUseHint } from "@society/contract";
import { NoticesPanel } from "@/components/NoticesPanel";
import { IconBadge } from "@/components/ui/Icon";
import { Page } from "@/components/layout/Page";
import { loadMyContext } from "@/lib/context";

export default async function NoticesPage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;
  const canPost = Boolean(context && canUseHint(context, "notices", "manage"));

  if (!tenantId) {
    return (
      <Page>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <IconBadge icon={Bell} size={48} />
          <h1 className="page-title" style={{ margin: 0 }}>
            Notices
          </h1>
        </div>
        <p className="page-lead">Join or create a society to read notices.</p>
      </Page>
    );
  }

  return (
    <Page width="wide">
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <IconBadge icon={Bell} size={48} />
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>
            Notices
          </h1>
          <p className="page-lead" style={{ margin: "4px 0 0" }}>
            Society announcements{canPost ? " · you can post" : ""}
          </p>
        </div>
      </div>
      <NoticesPanel tenantId={tenantId} canPost={canPost} />
    </Page>
  );
}
