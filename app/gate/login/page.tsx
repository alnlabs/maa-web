import Link from "next/link";
import { Shield } from "lucide-react";
import { GateLoginForm } from "@/components/GateLoginForm";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { poweredByLine } from "@/lib/brand";

export default function GateLoginPage() {
  return (
    <Page>
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { label: "Gate sign-in" }]}
        title="Gate sign-in"
        lead="Society code + PIN · name the on-duty guard"
        icon={Shield}
      />
      <GateLoginForm />
      <p style={{ marginTop: 24, fontSize: 13, color: "var(--ink-muted)" }}>
        Resident or admin? <Link href="/signin">Sign in here</Link>
      </p>
      <div style={{ marginTop: 32 }}>{poweredByLine()}</div>
    </Page>
  );
}
