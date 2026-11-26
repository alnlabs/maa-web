import { Database } from "lucide-react";
import { TenantDataPanel } from "@/components/TenantDataPanel";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { loadMyContext } from "@/lib/context";
import { redirect } from "next/navigation";

export default async function ManageDataPage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;
  if (!tenantId) redirect("/home");

  const roles =
    context?.memberships.find((m) => m.tenant_id === tenantId)?.roles || [];
  const canManage = Boolean(context?.is_platform_admin || roles.includes("admin"));
  if (!canManage) redirect("/home");

  const settings = (context?.tenant?.settings || {}) as {
    deletion?: { recoverable_until?: string };
  };
  const state = context?.tenant?.state || "active";

  return (
    <Page>
      <PageHeader
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Data & deletion" }]}
        title="Data & deletion"
        lead="Export your society records or start a recoverable deletion"
        icon={Database}
      />
      <TenantDataPanel
        tenantId={tenantId}
        tenantState={state}
        recoverableUntil={settings.deletion?.recoverable_until || null}
      />
    </Page>
  );
}
