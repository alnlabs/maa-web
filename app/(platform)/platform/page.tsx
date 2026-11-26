import { LayoutGrid } from "lucide-react";
import { PlatformTenantsPanel } from "@/components/PlatformTenantsPanel";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";

export default function PlatformHomePage() {
  return (
    <Page width="wide">
      <PageHeader
        crumbs={[{ href: "/home", label: "Society app" }, { label: "Tenants" }]}
        title="Tenants"
        lead="Lifecycle and entitlements — manual ops, no payment gateway"
        icon={LayoutGrid}
      />
      <PlatformTenantsPanel />
    </Page>
  );
}
