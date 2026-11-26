import { Settings2 } from "lucide-react";
import { SocietySettingsForm } from "@/components/SocietySettingsForm";
import { Card } from "@/components/ui/Card";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { loadMyContext } from "@/lib/context";

export default async function SocietySettingsPage() {
  const context = await loadMyContext();
  const tenant = context?.tenant;
  const tenantId = context?.active_tenant_id;

  if (!tenantId || !tenant) {
    return (
      <Page>
        <PageHeader
          crumbs={[{ href: "/admin", label: "Admin" }, { label: "Society settings" }]}
          title="Society settings"
          lead="No society selected."
          icon={Settings2}
        />
      </Page>
    );
  }

  const profile = tenant.profile;
  const settings = (tenant.settings || {}) as Record<string, unknown>;
  const address =
    profile?.address ||
    (typeof settings.address === "string" ? settings.address : "") ||
    "";
  const phone = profile?.phone || "";
  const email = profile?.email || "";
  const preset =
    profile?.preset || (typeof settings.preset === "string" ? settings.preset : null);

  return (
    <Page>
      <PageHeader
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Society settings" }]}
        title="Society settings"
        lead="Profile shown on receipts and invites"
        icon={Settings2}
      />
      <Card style={{ padding: 16 }}>
        <SocietySettingsForm
          tenantId={tenantId}
          initialName={tenant.name}
          initialAddress={address}
          initialPhone={phone}
          initialEmail={email}
          slug={tenant.slug}
          preset={preset}
          state={tenant.state}
        />
      </Card>
    </Page>
  );
}
