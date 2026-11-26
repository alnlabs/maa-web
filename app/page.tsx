import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Building2,
  ClipboardList,
  IndianRupee,
  KeyRound,
  LogIn,
  Plus,
  Shield,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconBadge } from "@/components/ui/Icon";
import { COMPANY, PRODUCT } from "@/lib/brand";
import { getAppEnv } from "@/lib/env";
import { loadMyContext, requireUser } from "@/lib/context";

export default async function MarketingHome() {
  const env = getAppEnv();
  const user = await requireUser().catch(() => null);
  const context = user ? await loadMyContext() : null;
  const hasSociety = Boolean(context?.active_tenant_id || context?.memberships?.length);

  return (
    <main className="marketing">
      <header style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <IconBadge icon={Building2} size={40} />
          <div>
            <p style={{ margin: 0, fontWeight: 700, letterSpacing: "0.08em", fontSize: 14 }}>
              {PRODUCT.short}
            </p>
            <p style={{ margin: "4px 0 0", color: "var(--ink-muted)", fontSize: 13 }}>
              {PRODUCT.full}
            </p>
          </div>
        </div>
        <Badge tone={env === "live" ? "danger" : "warning"} icon={Shield}>
          {env}
        </Badge>
      </header>

      <section style={{ display: "grid", gap: 16, maxWidth: 640 }}>
        <h1 style={{ margin: 0, fontSize: "clamp(2rem, 5vw, 3.2rem)", lineHeight: 1.1 }}>
          {PRODUCT.tagline}
        </h1>
        <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 18, lineHeight: 1.5 }}>
          Built for Indian apartment associations. Your society name leads inside the app —
          {PRODUCT.short} runs the platform behind it.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {user ? (
            hasSociety ? (
              <>
                <Link href="/home">
                  <Button type="button" icon={ArrowRight}>
                    Open {context?.tenant?.name || "app"}
                  </Button>
                </Link>
                <Link href="/join">
                  <Button type="button" variant="ghost" icon={KeyRound}>
                    Join another flat
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link href="/home">
                  <Button type="button" icon={ArrowRight}>
                    Open app
                  </Button>
                </Link>
                <Link href="/join">
                  <Button type="button" variant="secondary" icon={KeyRound}>
                    Join with invite
                  </Button>
                </Link>
                <Link href="/create-society">
                  <Button type="button" variant="ghost" icon={Plus}>
                    Create society
                  </Button>
                </Link>
              </>
            )
          ) : (
            <>
              <Link href="/signin">
                <Button type="button" icon={LogIn}>
                  Sign in
                </Button>
              </Link>
              <Link href="/join">
                <Button type="button" variant="secondary" icon={KeyRound}>
                  Join with invite
                </Button>
              </Link>
              <Link href="/create-society">
                <Button type="button" variant="ghost" icon={Plus}>
                  Create society
                </Button>
              </Link>
              <Link href="/gate/login">
                <Button type="button" variant="ghost" icon={Shield}>
                  Gate desk
                </Button>
              </Link>
            </>
          )}
        </div>
      </section>

      <section
        style={{
          display: "grid",
          gap: 16,
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        }}
      >
        {(
          [
            [Users, "Visitors & gate", "Passes and live approve at the gate."],
            [ClipboardList, "Requests", "Raise and track complaints."],
            [Bell, "Notices", "Replace WhatsApp broadcasts."],
            [IndianRupee, "Dues", "Record payments, receipts, export."],
          ] as const
        ).map(([icon, title, body]) => (
          <Card key={title}>
            <IconBadge icon={icon} size={40} />
            <h2 style={{ margin: "12px 0 8px", fontSize: 17 }}>{title}</h2>
            <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 14 }}>{body}</p>
          </Card>
        ))}
      </section>

      <footer style={{ color: "var(--ink-faint)", fontSize: 13 }}>
        {COMPANY.credit} · Product {PRODUCT.short}
      </footer>
    </main>
  );
}
