import Link from "next/link";
import { Building2, KeyRound, Plus } from "lucide-react";
import { LABEL_DEFAULTS, canUseHint } from "@society/contract";
import { HomeDashboard, type ShortcutIconName } from "@/components/HomeDashboard";
import { Button } from "@/components/ui/Button";
import { IconBadge } from "@/components/ui/Icon";
import { Page } from "@/components/layout/Page";
import { loadMyContext } from "@/lib/context";

export default async function ResidentHomePage() {
  const context = await loadMyContext();
  const hasSociety = Boolean(context?.active_tenant_id || context?.memberships?.length);

  if (!hasSociety) {
    return (
      <Page>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <IconBadge icon={Building2} size={48} />
          <h1 className="page-title" style={{ margin: 0 }}>
            Home
          </h1>
        </div>
        <p className="page-lead" style={{ maxWidth: "40rem" }}>
          No society linked yet. Join with an invite from your admin, or create a new society.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <Link href="/join">
            <Button type="button" icon={KeyRound}>
              Join with invite
            </Button>
          </Link>
          <Link href="/create-society">
            <Button type="button" variant="secondary" icon={Plus}>
              Create society
            </Button>
          </Link>
        </div>
      </Page>
    );
  }

  const tenantId =
    context!.active_tenant_id || context!.memberships[0]?.tenant_id;
  if (!tenantId) {
    return (
      <Page>
        <p className="page-lead">Could not load society context.</p>
      </Page>
    );
  }

  const showVisitors = canUseHint(context!, "visitors");
  const showRequests = canUseHint(context!, "requests");
  const showNotices = canUseHint(context!, "notices");
  const showDues = canUseHint(context!, "dues");

  const shortcuts = [
    showVisitors
      ? {
          href: "/visitors",
          label: LABEL_DEFAULTS.action_add_visitor,
          icon: "user-plus" as ShortcutIconName,
        }
      : null,
    showRequests
      ? {
          href: "/requests",
          label: LABEL_DEFAULTS.action_raise_request,
          icon: "clipboard-list" as ShortcutIconName,
        }
      : null,
    showNotices
      ? { href: "/notices", label: LABEL_DEFAULTS.nav_notices, icon: "bell" as ShortcutIconName }
      : null,
    showDues
      ? { href: "/dues", label: LABEL_DEFAULTS.nav_dues, icon: "indian-rupee" as ShortcutIconName }
      : null,
  ].filter(Boolean) as { href: string; label: string; icon: ShortcutIconName }[];

  const membership =
    context?.memberships.find((m) => m.tenant_id === tenantId) ||
    context?.memberships.find((m) => m.flat_number);

  return (
    <Page width="wide">
      <HomeDashboard
        tenantId={tenantId}
        societyName={context?.tenant?.name || membership?.tenant_name || "Society"}
        flatLabel={membership?.flat_number || null}
        shortcuts={shortcuts}
      />
    </Page>
  );
}
