import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Building2, LogOut, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { resolveShell, t, visibleMenuGroups } from "@society/contract";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SocietySwitcher } from "@/components/SocietySwitcher";
import { SupportAccessBanner } from "@/components/SupportAccessBanner";
import { signOut } from "@/app/actions/auth";
import { poweredByLine, societyTitle } from "@/lib/brand";
import { loadMyContext, requireUser } from "@/lib/context";
import { MENU_ICONS } from "@/lib/menuIcons";

type NavLink = { href: string; label: string; icon: LucideIcon };
type NavGroup = { key: string; label: string | null; links: NavLink[] };

/** Society shell — desktop sidebar + fluid content; phone top bar. Not a 960px phone column. */
export default async function AppShellLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser().catch(() => null);
  if (!user) redirect("/signin?next=/home");

  const pathname = (await headers()).get("x-pathname") || "";
  const onProfile = pathname === "/me" || pathname.startsWith("/me/");

  const context = await loadMyContext();
  const membership =
    context?.memberships.find((m) => m.tenant_id === context.active_tenant_id) ||
    context?.memberships?.[0];
  const society = societyTitle(
    context?.tenant?.name ||
      membership?.tenant_name ||
      (context?.memberships?.length ? "Society" : "MAA"),
  );

  const shell = context ? resolveShell(context) : "none";
  if (!onProfile) {
    if (shell === "gate") redirect("/gate");
    if (shell === "work") redirect("/work");
  }

  const isAdmin = Boolean(
    context?.is_platform_admin ||
      membership?.roles.includes("admin") ||
      context?.memberships
        .filter((item) => item.tenant_id === context.active_tenant_id)
        .some((item) => item.roles.includes("admin")),
  );

  function toNavGroups(platform: "web" | "mobile"): NavGroup[] {
    const mapped: NavGroup[] = context
      ? visibleMenuGroups(context, platform, "resident").map((group) => ({
          key: group.section,
          // Only label the Admin block — home links stay unlabeled
          label: group.section === "manage" ? t(context.labels, group.labelKey) : null,
          links: group.items.map((item) => ({
            href: item.route,
            label: t(context.labels, item.labelKey),
            icon: MENU_ICONS[item.icon],
          })),
        }))
      : [{ key: "home", label: null, links: [{ href: "/home", label: "Home", icon: MENU_ICONS.home }] }];

    if (context?.is_platform_admin) {
      const adminGroup = mapped.find((g) => g.key === "manage");
      const platformLink = {
        href: "/platform",
        label: "Platform",
        icon: MENU_ICONS["settings-2"],
      };
      if (adminGroup) adminGroup.links.push(platformLink);
      else mapped.push({ key: "manage", label: "Admin", links: [platformLink] });
    }
    return mapped;
  }

  // Desktop sidebar lists Admin children; phone top bar keeps Manage hub only.
  const groups = toNavGroups("web");
  const mobileLinks = toNavGroups("mobile").flatMap((g) => g.links);
  const support = context?.support_access ?? null;
  const tenantState = context?.tenant?.state;
  const pendingDeletion = tenantState === "pending_deletion";
  const suspended = tenantState === "suspended" || tenantState === "past_due";

  function renderNav(ariaLabel: string, withGroups: boolean) {
    return (
      <nav className="shell-nav" aria-label={ariaLabel}>
        {withGroups
          ? groups.map((group) => (
              <div key={group.key} className="shell-nav-group">
                {group.label ? (
                  <p className="shell-nav-heading">{group.label}</p>
                ) : null}
                {group.links.map((item) => (
                  <Link key={item.href} href={item.href} className="shell-nav-link">
                    <Icon icon={item.icon} size="sm" />
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
            ))
          : mobileLinks.map((item) => (
              <Link key={item.href} href={item.href} className="shell-nav-link">
                <Icon icon={item.icon} size="sm" />
                <span>{item.label}</span>
              </Link>
            ))}
      </nav>
    );
  }

  return (
    <div className="shell">
      {support ? <SupportAccessBanner support={support} /> : null}
      {pendingDeletion ? (
        <div
          role="status"
          style={{
            background: "rgba(220, 38, 38, 0.1)",
            borderBottom: "1px solid rgba(220, 38, 38, 0.35)",
            padding: "10px 16px",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          This society is pending deletion (read-only).{" "}
          <Link href="/admin/data" style={{ color: "var(--brand-strong)" }}>
            Export or recover →
          </Link>
        </div>
      ) : null}
      {suspended ? (
        <div
          role="status"
          style={{
            background: "rgba(217, 119, 6, 0.14)",
            borderBottom: "1px solid rgba(217, 119, 6, 0.35)",
            padding: "10px 16px",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {tenantState === "past_due"
            ? "Subscription past due — some features may be limited. Contact your society admin."
            : "This society is suspended. Contact MAA support if this is unexpected."}
        </div>
      ) : null}
      <header className="shell-top">
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <Icon icon={Building2} size="md" style={{ color: "var(--brand-strong)" }} />
          <div style={{ minWidth: 0 }}>
            <strong style={{ display: "block", fontSize: "1rem" }}>{society}</strong>
            <span style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
              {isAdmin ? "Admin" : "Resident"}
            </span>
            {context?.memberships?.length ? (
              <div style={{ marginTop: 4 }}>
                <SocietySwitcher
                  memberships={context.memberships.map((m) => ({
                    tenant_id: m.tenant_id,
                    tenant_name: m.tenant_name,
                  }))}
                  activeTenantId={context.active_tenant_id}
                />
              </div>
            ) : null}
          </div>
        </div>
        {renderNav("Primary", false)}
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <Link href="/me" className="shell-nav-link" aria-label="My profile">
            <Icon icon={UserRound} size="sm" />
            <span>Profile</span>
          </Link>
          <form action={signOut}>
            <Button type="submit" variant="ghost" icon={LogOut}>
              Sign out
            </Button>
          </form>
        </div>
      </header>

      <aside className="shell-side">
        <div className="side-brand">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <Icon icon={Building2} size="md" style={{ color: "#34d399" }} />
            <strong>{society}</strong>
          </div>
          <span>{isAdmin ? "Admin" : "Resident"}</span>
          {context?.memberships?.length ? (
            <div style={{ marginTop: 8 }}>
              <SocietySwitcher
                memberships={context.memberships.map((m) => ({
                  tenant_id: m.tenant_id,
                  tenant_name: m.tenant_name,
                }))}
                activeTenantId={context.active_tenant_id}
              />
            </div>
          ) : null}
        </div>
        {renderNav("Primary", true)}
        <div className="shell-footer-desktop">
          <Link
            href="/me"
            className="shell-nav-link"
            style={{ marginBottom: 8, width: "100%", justifyContent: "flex-start" }}
          >
            <Icon icon={UserRound} size="sm" />
            <span>My profile</span>
          </Link>
          <form action={signOut} style={{ marginBottom: 12 }}>
            <Button type="submit" variant="secondary" icon={LogOut} style={{ width: "100%" }}>
              Sign out
            </Button>
          </form>
          {poweredByLine()}
        </div>
      </aside>

      <div
        className="shell-body"
        style={{ flex: 1, minWidth: 0, width: "100%", display: "flex", flexDirection: "column" }}
      >
        <main className="shell-main">{children}</main>
        <footer className="shell-footer shell-footer-mobile">{poweredByLine()}</footer>
      </div>
    </div>
  );
}
