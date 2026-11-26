import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, KeyRound } from "lucide-react";
import { BackLink } from "@/components/ui/BackLink";
import { Card } from "@/components/ui/Card";
import { Icon, IconBadge } from "@/components/ui/Icon";
import { CreateSocietyForm } from "@/components/CreateSocietyForm";
import { PRODUCT } from "@/lib/brand";
import { loadMyContext, requireUser } from "@/lib/context";

export default async function CreateSocietyPage() {
  const user = await requireUser().catch(() => null);
  if (!user) redirect("/signin?next=/create-society");

  const context = await loadMyContext();
  if (context?.active_tenant_id || context?.memberships?.length) {
    redirect("/home");
  }

  return (
    <main style={{ maxWidth: 520, margin: "48px auto", padding: 20 }}>
      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <BackLink href="/" label="Home" />
          <IconBadge icon={Building2} size={40} />
          <div>
            <p style={{ margin: 0, fontWeight: 700 }}>{PRODUCT.short}</p>
            <h1 style={{ margin: "4px 0 0", fontSize: 24 }}>Create society</h1>
          </div>
        </div>
        <p style={{ color: "var(--ink-muted)", fontSize: 14, marginTop: 12 }}>
          Pick a preset now. You can import flats and invite residents next.
        </p>
        <CreateSocietyForm />
        <p style={{ marginTop: 16, display: "flex", flexWrap: "wrap", gap: 16 }}>
          <Link
            href="/join"
            style={{
              fontSize: 14,
              color: "var(--ink-muted)",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Icon icon={KeyRound} size={14} />
            Have an invite? Join
          </Link>
        </p>
      </Card>
    </main>
  );
}
