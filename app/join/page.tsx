import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { BackLink } from "@/components/ui/BackLink";
import { Card } from "@/components/ui/Card";
import { IconBadge } from "@/components/ui/Icon";
import { JoinInviteForm } from "@/components/JoinInviteForm";
import { PRODUCT } from "@/lib/brand";
import { requireUser } from "@/lib/context";

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const params = await searchParams;
  const user = await requireUser().catch(() => null);
  if (!user) {
    const next = params.code ? `/join?code=${encodeURIComponent(params.code)}` : "/join";
    redirect(`/signin?next=${encodeURIComponent(next)}`);
  }

  return (
    <main
      style={{
        width: "100%",
        maxWidth: "28rem",
        margin: "0 auto",
        padding: "clamp(2rem, 6vw, 4rem) 1.25rem",
      }}
    >
      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <BackLink href="/home" label="Home" />
          <IconBadge icon={KeyRound} size={40} />
          <div>
            <p style={{ margin: 0, fontWeight: 700 }}>{PRODUCT.short}</p>
            <h1 style={{ margin: "4px 0 0", fontSize: "1.75rem" }}>Join with invite</h1>
          </div>
        </div>
        <p style={{ margin: "16px 0", color: "var(--ink-muted)", fontSize: "1rem" }}>
          {params.code
            ? "Confirm below to join the flat linked to this invite."
            : "Open the join link from your society admin, or paste the invite code."}
        </p>
        <JoinInviteForm initialCode={params.code || ""} />
      </Card>
    </main>
  );
}
