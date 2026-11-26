"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { createClient } from "@/lib/supabase/client";

type Mode = "loading" | "enroll" | "verify";

type EnrollState = {
  factorId: string;
  qr: string;
  secret: string;
};

export function PlatformMfaGate({
  initialMfaOk,
  children,
}: {
  initialMfaOk: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const [unlocked, setUnlocked] = useState(initialMfaOk);
  const [mode, setMode] = useState<Mode>(initialMfaOk ? "verify" : "loading");
  const [enroll, setEnroll] = useState<EnrollState | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refreshAal = useCallback(async () => {
    const supabase = createClient();
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel === "aal2") {
      setUnlocked(true);
      router.refresh();
      return true;
    }
    return false;
  }, [router]);

  useEffect(() => {
    if (initialMfaOk) {
      setUnlocked(true);
      return;
    }
    let cancelled = false;

    async function boot() {
      setMessage(null);
      try {
        const supabase = createClient();
        if (await refreshAal()) return;

        const { data: factors, error } = await supabase.auth.mfa.listFactors();
        if (error) throw error;
        if (cancelled) return;

        const verified = factors?.totp?.find((f) => f.status === "verified");
        if (verified) {
          setFactorId(verified.id);
          setMode("verify");
          return;
        }

        // Drop abandoned (unverified) factors so enroll can create a fresh QR
        const abandoned =
          factors?.all?.filter((f) => f.factor_type === "totp" && f.status !== "verified") ?? [];
        for (const f of abandoned) {
          await supabase.auth.mfa.unenroll({ factorId: f.id });
        }

        const { data: enrolled, error: enrollError } = await supabase.auth.mfa.enroll({
          factorType: "totp",
          friendlyName: "MAA Platform",
        });
        if (enrollError) throw enrollError;
        if (cancelled || !enrolled) return;

        setEnroll({
          factorId: enrolled.id,
          qr: enrolled.totp.qr_code,
          secret: enrolled.totp.secret,
        });
        setFactorId(enrolled.id);
        setMode("enroll");
      } catch (err) {
        if (!cancelled) {
          setMessage(
            err instanceof Error
              ? err.message
              : "Could not start MFA. Enable TOTP in Supabase Auth → MFA.",
          );
          setMode("verify");
        }
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [initialMfaOk, refreshAal]);

  async function submitCode(event: React.FormEvent) {
    event.preventDefault();
    if (!factorId || code.trim().length < 6) return;
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId,
      });
      if (challengeError) throw challengeError;

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code: code.trim(),
      });
      if (verifyError) throw verifyError;

      setCode("");
      setUnlocked(true);
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Invalid code. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (unlocked) {
    return <>{children}</>;
  }

  return (
    <Card style={{ padding: 20, maxWidth: 440, margin: "24px auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <ShieldCheck size={28} color="var(--brand-strong)" aria-hidden />
        <div>
          <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Confirm it&apos;s you</h2>
          <p style={{ margin: "4px 0 0", color: "var(--ink-muted)", fontSize: 14 }}>
            Platform ops require an authenticator app code (MFA).
          </p>
        </div>
      </div>

      {mode === "loading" ? (
        <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 14 }}>Checking security…</p>
      ) : null}

      {mode === "enroll" && enroll ? (
        <div style={{ marginBottom: 16 }}>
          <p style={{ margin: "0 0 12px", fontSize: 14, color: "var(--ink-muted)" }}>
            Scan this QR with Google Authenticator, 1Password, or Authy. Then enter the 6-digit
            code.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={enroll.qr}
            alt="Authenticator QR code"
            width={180}
            height={180}
            style={{
              display: "block",
              margin: "0 auto 12px",
              background: "#fff",
              borderRadius: 8,
            }}
          />
          <p
            style={{
              margin: 0,
              fontSize: 12,
              color: "var(--ink-faint)",
              wordBreak: "break-all",
              fontFamily: "ui-monospace, monospace",
            }}
          >
            Manual secret: {enroll.secret}
          </p>
        </div>
      ) : null}

      {mode === "verify" && !enroll ? (
        <p style={{ margin: "0 0 12px", fontSize: 14, color: "var(--ink-muted)" }}>
          Enter the 6-digit code from your authenticator app.
        </p>
      ) : null}

      {(mode === "enroll" || mode === "verify") && factorId ? (
        <form onSubmit={(e) => void submitCode(e)}>
          <label
            htmlFor="platform-mfa-code"
            style={{ display: "block", fontSize: 13, marginBottom: 6, color: "var(--ink-muted)" }}
          >
            Authentication code
          </label>
          <input
            id="platform-mfa-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={8}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\s/g, ""))}
            placeholder="123456"
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid var(--line)",
              fontSize: 18,
              letterSpacing: "0.2em",
              marginBottom: 12,
              fontFamily: "ui-monospace, monospace",
            }}
          />
          <Button type="submit" disabled={busy || code.trim().length < 6} icon={KeyRound}>
            {busy ? "Verifying…" : mode === "enroll" ? "Enable MFA" : "Continue"}
          </Button>
        </form>
      ) : null}

      {message ? (
        <p style={{ margin: "12px 0 0", color: "var(--danger)", fontSize: 13 }}>{message}</p>
      ) : null}
    </Card>
  );
}
