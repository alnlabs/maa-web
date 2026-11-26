import { Building2 } from "lucide-react";
import { PlatformTenantDetail } from "@/components/PlatformTenantDetail";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";

export default async function PlatformTenantPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Page width="wide">
      <PageHeader
        crumbs={[{ href: "/platform", label: "Tenants" }, { label: "Tenant" }]}
        title="Tenant"
        lead="Extend trial, suspend, reinstate, entitlement overrides"
        icon={Building2}
      />
      <PlatformTenantDetail tenantId={id} />
    </Page>
  );
}
