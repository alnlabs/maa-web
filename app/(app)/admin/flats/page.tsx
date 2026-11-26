import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2 } from "lucide-react";
import { FlatsStatusPanel } from "@/components/FlatsStatusPanel";
import { Card } from "@/components/ui/Card";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { loadMyContext } from "@/lib/context";

export default async function ManageFlatsPage() {
  const context = await loadMyContext();
  const tenantId = context?.active_tenant_id;
  const isAdmin = Boolean(
    context?.is_platform_admin ||
      context?.memberships.some((item) => item.roles.includes("admin")),
  );

  if (!tenantId) {
    return (
      <Page>
        <PageHeader
          crumbs={[{ href: "/admin", label: "Admin" }, { label: "Flat status" }]}
          title="Flats"
          icon={Building2}
        />
        <Card>
          <p style={{ margin: 0 }}>No society linked yet.</p>
          <p style={{ margin: "12px 0 0" }}>
            <Link href="/create-society" style={{ fontWeight: 700, color: "var(--brand-strong)" }}>
              Create society →
            </Link>
          </p>
        </Card>
      </Page>
    );
  }

  if (!isAdmin) redirect("/home");

  return (
    <Page width="wide">
      <PageHeader
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Flat status" }]}
        title="Flat status"
        lead={`${context?.tenant?.name || "Society"} · who is invited, pending, or already joined`}
        icon={Building2}
      />
      <FlatsStatusPanel tenantId={tenantId} />
    </Page>
  );
}
