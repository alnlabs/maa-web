import { Shield } from "lucide-react";
import { GuardsPanel } from "@/components/GuardsPanel";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { loadMyContext } from "@/lib/context";

export default async function ManageGuardsPage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;
  const slug = context?.tenant?.slug;

  if (!tenantId || !slug) {
    return (
      <Page>
        <PageHeader
          crumbs={[{ href: "/admin", label: "Admin" }, { label: "Gate guards" }]}
          title="Guards"
          lead="No society linked."
          icon={Shield}
        />
      </Page>
    );
  }

  return (
    <Page width="wide">
      <PageHeader
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Gate guards" }]}
        title="Gate guards"
        lead="Create PIN accounts for the desk · login at /gate/login"
        icon={Shield}
      />
      <GuardsPanel tenantId={tenantId} tenantSlug={slug} />
    </Page>
  );
}
