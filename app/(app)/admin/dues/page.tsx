import { IndianRupee } from "lucide-react";
import { DuesPanel } from "@/components/DuesPanel";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { loadMyContext } from "@/lib/context";

export default async function ManageDuesPage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;

  if (!tenantId) {
    return (
      <Page>
        <PageHeader
          crumbs={[{ href: "/admin", label: "Admin" }, { label: "Society dues" }]}
          title="Society dues"
          lead="No society linked."
          icon={IndianRupee}
        />
      </Page>
    );
  }

  return (
    <Page width="wide">
      <PageHeader
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Society dues" }]}
        title="Society dues"
        lead="Post charges, record payments, reverse mistakes"
        icon={IndianRupee}
      />
      <DuesPanel tenantId={tenantId} flatId={null} canManage />
    </Page>
  );
}
