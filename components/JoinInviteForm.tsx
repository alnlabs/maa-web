"use client";

import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Home, KeyRound, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { mapRpcError, errorMessage } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

export function JoinInviteForm({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [joined, setJoined] = useState<{
    tenant_name?: string;
    flat_number?: string | null;
    role?: string;
  } | null>(null);

  const fieldStyle: CSSProperties = {
    width: "100%",
    minHeight: 48,
    borderRadius: 12,
    border: "1px solid var(--line)",
    padding: "0 14px",
    fontSize: "1.0625rem",
    background: "var(--paper-raised)",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  };

  async function onJoin(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push(`/signin?next=${encodeURIComponent(`/join?code=${code.trim()}`)}`);
        return;
      }

      const { data, error } = await supabase.rpc("join_with_invite_v1", {
        p_code: code.trim(),
      });
      if (error) throw error;

      const result = data as {
        tenant_name?: string;
        flat_number?: string | null;
        role?: string;
        already_member?: boolean;
      };
      setJoined(result);
      setMessage(
        result.already_member
          ? "You are already a member of this flat."
          : `Joined ${result.tenant_name || "society"}${
              result.flat_number ? ` · Flat ${result.flat_number}` : ""
            }.`,
      );

      if (pin.trim()) {
        const { error: pinError } = await supabase.rpc("set_pin_v1", { p_pin: pin.trim() });
        if (pinError) {
          setMessage((prev) => `${prev || ""} PIN not saved: use 6 digits.`);
        }
      }

      router.refresh();
      const next =
        result.role === "staff"
          ? "/work"
          : result.role === "security"
            ? "/gate"
            : result.role === "admin"
              ? "/admin"
              : "/home";
      router.push(next);
    } catch (err) {
      const appError = mapRpcError(err);
      const raw =
        err && typeof err === "object" && "message" in err
          ? String((err as { message?: unknown }).message || "")
          : err instanceof Error
            ? err.message
            : "";
      if (/not found|P0002/i.test(raw)) setMessage("Invite code not found. Ask admin for a fresh link.");
      else if (/already used|23505/i.test(raw)) setMessage("This invite was already used.");
      else if (/expired/i.test(raw)) setMessage("This invite has expired. Ask admin for a new link.");
      else if (/not authenticated|42501/i.test(raw)) setMessage("Sign in again, then open the join link.");
      else setMessage(errorMessage(appError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onJoin} style={{ display: "grid", gap: 14 }}>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Icon icon={KeyRound} size={14} />
          {initialCode ? "Invite from your link" : "Invite code"}
        </span>
        <input
          required
          minLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="ABCD1234"
          autoComplete="one-time-code"
          readOnly={Boolean(initialCode)}
          style={{
            ...fieldStyle,
            opacity: initialCode ? 0.85 : 1,
          }}
        />
      </label>

      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Icon icon={Lock} size={14} />
          Optional PIN (6 digits) — for phone login later
        </span>
        <input
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="Optional"
          style={{ ...fieldStyle, textTransform: "none", letterSpacing: "0.2em" }}
        />
      </label>

      <Button type="submit" icon={KeyRound} disabled={busy}>
        {busy ? "Joining…" : "Join society"}
      </Button>

      {message ? (
        <p style={{ margin: 0, fontSize: 14, color: joined ? "var(--success)" : "var(--ink-muted)" }}>
          {message}
        </p>
      ) : null}

      {joined ? (
        <Button type="button" variant="secondary" icon={Home} onClick={() => router.push("/home")}>
          Go to home
        </Button>
      ) : null}
    </form>
  );
}
