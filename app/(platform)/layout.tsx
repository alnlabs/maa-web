import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, LogOut, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon, IconBadge } from "@/components/ui/Icon";
import { Page } from "@/components/layout/Page";
import { signOut } from "@/app/actions/auth";
import { poweredByLine } from "@/lib/brand";
import { loadMyContext, requireUser } from "@/lib/context";
import { getPlatformMfaStatus } from "@/lib/platformMfa";
import { ClaimPlatformOwnerButton } from "@/components/ClaimPlatformOwnerButton";
import { PlatformMfaGate } from "@/components/PlatformMfaGate";

/** Separate shell for MAA platform ops — not the society app. */
export default async function PlatformShellLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser().catch(() => null);
  if (!user) redirect("/signin?next=/platform");

  const context = await loadMyContext();
  if (!context?.is_platform_admin) {
    return (
      <Page>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <IconBadge icon={Building2} size={48} />
          <div>
            <h1 className="page-title" style={{ margin: 0 }}>
              MAA Platform
            </h1>
            <p className="page-lead" style={{ margin: "4px 0 0" }}>
              This console is for ALN Labs operators only
            </p>
          </div>
        </div>
        <Card style={{ padding: 16, maxWidth: 480 }}>
          <p style={{ margin: "0 0 16px", color: "var(--ink-muted)", fontSize: 14 }}>
            If no platform owner exists yet, you can claim it once. Otherwise ask an existing owner
            to add you in <code>platform_users</code>.
          </p>
          <ClaimPlatformOwnerButton />
          <p style={{ margin: "16px 0 0" }}>
            <Link href="/home">Back to society app</Link>
          </p>
        </Card>
      </Page>
    );
  }

  const mfa = await getPlatformMfaStatus();
  const links = [{ href: "/platform", label: "Tenants", icon: LayoutGrid }];

  return (
    <div className="shell">
      <header className="shell-top">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Icon icon={Building2} size="md" style={{ color: "var(--brand-strong)" }} />
          <div>
            <strong style={{ display: "block", fontSize: "1rem" }}>MAA Platform</strong>
            <span style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>Ops console</span>
          </div>
        </div>
        <nav className="shell-nav" aria-label="Platform">
          {links.map((item) => (
            <Link key={item.href} href={item.href} className="shell-nav-link">
              <Icon icon={item.icon} size="sm" />
              <span>{item.label}</span>
            </Link>
          ))}
          <Link href="/home" className="shell-nav-link">
            Society app
          </Link>
        </nav>
        <form action={signOut}>
          <Button type="submit" variant="ghost" icon={LogOut}>
            Sign out
          </Button>
        </form>
      </header>

      <aside className="shell-side">
        <div className="side-brand">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <Icon icon={Building2} size="md" style={{ color: "#34d399" }} />
            <strong>MAA Platform</strong>
          </div>
          <span>Ops console · MFA</span>
        </div>
        <nav className="shell-nav" aria-label="Platform">
          {links.map((item) => (
            <Link key={item.href} href={item.href} className="shell-nav-link">
              <Icon icon={item.icon} size="sm" />
              <span>{item.label}</span>
            </Link>
          ))}
          <Link href="/home" className="shell-nav-link">
            Society app
          </Link>
        </nav>
        <div className="shell-footer-desktop">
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
        <main className="shell-main">
          <PlatformMfaGate initialMfaOk={mfa.mfaOk}>{children}</PlatformMfaGate>
        </main>
        <footer className="shell-footer shell-footer-mobile">{poweredByLine()}</footer>
      </div>
    </div>
  );
}
