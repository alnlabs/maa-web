import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, LogOut, UserRound } from "lucide-react";
import { resolveShell, t, visibleMenuItems } from "@society/contract";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { signOut } from "@/app/actions/auth";
import { poweredByLine, societyTitle } from "@/lib/brand";
import { loadMyContext, requireUser } from "@/lib/context";
import { MENU_ICONS } from "@/lib/menuIcons";

/** Minimal shell for gate and work desks. */
export default async function DeskShellLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser().catch(() => null);
  if (!user) redirect("/gate/login");

  const context = await loadMyContext();
  if (!context) redirect("/home");

  const shell = resolveShell(context);
  if (shell === "resident") redirect("/home");
  if (shell === "none") redirect("/home");

  const membership = context.memberships[0];
  const society = societyTitle(context.tenant?.name || membership?.tenant_name || "Society");
  const links = visibleMenuItems(context, "web", shell).map((item) => ({
    href: item.route,
    label: t(context.labels, item.labelKey),
    icon: MENU_ICONS[item.icon],
  }));

  return (
    <div className="shell">
      <header className="shell-top">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Icon icon={Building2} size="md" style={{ color: "var(--brand-strong)" }} />
          <div>
            <strong style={{ display: "block", fontSize: "1rem" }}>{society}</strong>
            <span style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
              {shell === "gate" ? "Gate desk" : "Work desk"}
            </span>
          </div>
        </div>
        <nav className="shell-nav" aria-label="Desk">
          {links.map((item) => (
            <Link key={item.href} href={item.href} className="shell-nav-link">
              <Icon icon={item.icon} size="sm" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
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
          <span>{shell === "gate" ? "Gate desk" : "Work desk"}</span>
        </div>
        <nav className="shell-nav" aria-label="Desk">
          {links.map((item) => (
            <Link key={item.href} href={item.href} className="shell-nav-link">
              <Icon icon={item.icon} size="sm" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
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
