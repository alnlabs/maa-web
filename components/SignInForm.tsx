"use client";

import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn, Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"magic" | "password">("password");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function withGoogle() {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/home`,
        },
      });
      if (error) setMessage(error.message);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  async function withEmail(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/home`,
          },
        });
        if (error) throw error;
        setMessage("Check your email for the sign-in link.");
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        // Local-friendly: create account if missing
        if (error.message.toLowerCase().includes("invalid login")) {
          const { error: signUpError } = await supabase.auth.signUp({
            email: email.trim(),
            password,
          });
          if (signUpError) throw signUpError;
          setMessage("Account created. You are signed in.");
          router.replace("/home");
          router.refresh();
          return;
        }
        throw error;
      }
      router.replace("/home");
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  const fieldStyle: CSSProperties = {
    width: "100%",
    minHeight: 44,
    borderRadius: 12,
    border: "1px solid var(--line)",
    padding: "0 12px",
    background: "var(--paper-raised)",
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <Button type="button" icon={LogIn} onClick={withGoogle} disabled={busy}>
        Continue with Google
      </Button>

      <div style={{ display: "flex", gap: 8, fontSize: 13 }}>
        <button
          type="button"
          onClick={() => setMode("password")}
          style={{
            background: "none",
            border: "none",
            fontWeight: mode === "password" ? 700 : 500,
            color: mode === "password" ? "var(--ink)" : "var(--ink-muted)",
            cursor: "pointer",
          }}
        >
          Email + password
        </button>
        <button
          type="button"
          onClick={() => setMode("magic")}
          style={{
            background: "none",
            border: "none",
            fontWeight: mode === "magic" ? 700 : 500,
            color: mode === "magic" ? "var(--ink)" : "var(--ink-muted)",
            cursor: "pointer",
          }}
        >
          Email link
        </button>
      </div>

      <form onSubmit={withEmail} style={{ display: "grid", gap: 10 }}>
        <input
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={fieldStyle}
          autoComplete="email"
        />
        {mode === "password" ? (
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={fieldStyle}
            autoComplete="current-password"
          />
        ) : null}
        <Button
          type="submit"
          variant="secondary"
          icon={mode === "magic" ? Mail : KeyRound}
          disabled={busy}
        >
          {mode === "magic" ? "Send link" : "Sign in / create account"}
        </Button>
      </form>

      {message ? (
        <p style={{ margin: 0, fontSize: 14, color: "var(--ink-muted)" }}>{message}</p>
      ) : null}
    </div>
  );
}
