import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, LogIn } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Icon, IconBadge } from "@/components/ui/Icon";
import { SignInForm } from "@/components/SignInForm";
import { PRODUCT } from "@/lib/brand";
import { getSupabaseConfig } from "@/lib/env";
import { requireUser } from "@/lib/context";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const user = await requireUser().catch(() => null);
  if (user) redirect(params.next || "/home");

  const { configured } = getSupabaseConfig();

  return (
    <main style={{ maxWidth: 420, margin: "64px auto", padding: 20 }}>
      <Card>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <IconBadge icon={LogIn} size={40} />
          <div>
            <p style={{ margin: 0, fontWeight: 700 }}>{PRODUCT.short}</p>
            <h1 style={{ margin: "4px 0 0", fontSize: 24 }}>Sign in</h1>
          </div>
        </div>
        <p style={{ color: "var(--ink-muted)", fontSize: 14, marginTop: 12 }}>
          Google (when configured), email link, or email + password for local/staging.
        </p>
        {!configured ? (
          <p style={{ color: "var(--warning)", fontSize: 14 }}>
            Supabase is not configured. Copy `.env.staging.example` → `.env.local`.
          </p>
        ) : (
          <SignInForm />
        )}
        {params.error ? (
          <p style={{ color: "var(--danger)", fontSize: 14 }}>Sign-in failed. Try again.</p>
        ) : null}
        <p style={{ marginTop: 16 }}>
          <Link
            href="/"
            style={{
              fontSize: 14,
              color: "var(--ink-muted)",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Icon icon={ArrowLeft} size={14} />
            Back
          </Link>
        </p>
      </Card>
    </main>
  );
}
