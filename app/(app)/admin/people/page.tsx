import { PeoplePanel } from "@/components/PeoplePanel";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { loadMyContext } from "@/lib/context";

export default async function PeoplePage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;

  if (!tenantId) {
    return (
      <Page>
        <PageHeader
          crumbs={[{ href: "/admin", label: "Admin" }, { label: "People" }]}
          title="People"
          lead="No society selected."
        />
      </Page>
    );
  }

  return (
    <Page width="wide">
      <PeoplePanel tenantId={tenantId} />
    </Page>
  );
}
