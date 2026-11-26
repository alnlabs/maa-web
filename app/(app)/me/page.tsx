import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { MyProfileForm } from "@/components/MyProfileForm";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Page, Section } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { signOut } from "@/app/actions/auth";
import { loadMyContext, requireUser } from "@/lib/context";

export default async function MePage() {
  await requireUser();
  const context = await loadMyContext();
  const user = context?.user;

  return (
    <Page>
      <PageHeader
        crumbs={[{ href: "/home", label: "Home" }, { label: "My profile" }]}
        title="My profile"
        lead="Your name and phone across societies"
        icon={UserRound}
      />

      <Card style={{ padding: 16, marginBottom: 20 }}>
        <MyProfileForm
          initialName={user?.name || ""}
          initialPhone={user?.phone || ""}
        />
      </Card>

      <Section title="My memberships">
        <Card style={{ padding: 0, overflow: "hidden" }}>
          {!context?.memberships?.length ? (
            <p style={{ margin: 0, padding: 16, color: "var(--ink-muted)", fontSize: 14 }}>
              No societies yet.{" "}
              <Link href="/join">Join with an invite</Link> or{" "}
              <Link href="/create-society">create a society</Link>.
            </p>
          ) : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {context.memberships.map((m) => (
                <li
                  key={m.membership_id}
                  style={{
                    padding: "12px 16px",
                    borderTop: "1px solid var(--line)",
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <strong>{m.tenant_name}</strong>
                    <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                      {m.flat_number ? `Flat ${m.flat_number}` : "No flat"} · {m.status}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {m.roles.map((r) => (
                      <Badge key={r} tone="neutral">
                        {r}
                      </Badge>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </Section>

      <form action={signOut} style={{ marginTop: 24 }}>
        <Button type="submit" variant="secondary" icon={LogOut}>
          Sign out
        </Button>
      </form>
    </Page>
  );
}
