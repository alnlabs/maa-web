import { Type } from "lucide-react";
import { WordingsPanel } from "@/components/WordingsPanel";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { loadMyContext } from "@/lib/context";

export default async function ManageWordingsPage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;

  if (!tenantId) {
    return (
      <Page>
        <PageHeader
          crumbs={[{ href: "/admin", label: "Admin" }, { label: "Wordings" }]}
          title="Wordings"
          lead="No society linked."
          icon={Type}
        />
      </Page>
    );
  }

  return (
    <Page width="wide">
      <PageHeader
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Wordings" }]}
        title="Wordings"
        lead="Rename menus, buttons and empty states for your society"
        icon={Type}
      />
      <WordingsPanel tenantId={tenantId} />
    </Page>
  );
}
