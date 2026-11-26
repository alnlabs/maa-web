"use client";

import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

const fieldStyle: CSSProperties = {
  width: "100%",
  minHeight: 44,
  borderRadius: 12,
  border: "1px solid var(--line)",
  padding: "0 14px",
  fontSize: "1rem",
  background: "var(--paper-raised)",
};

export function MyProfileForm({
  initialName,
  initialPhone,
}: {
  initialName: string;
  initialPhone: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("update_my_profile_v1", {
        p_name: name.trim(),
        p_phone: phone.trim(),
      });
      if (error) throw error;
      setMessage("Saved.");
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} style={{ display: "grid", gap: 14, maxWidth: 420 }}>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Display name</span>
        <input
          required
          minLength={1}
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={fieldStyle}
        />
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Phone</span>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          style={fieldStyle}
        />
      </label>
      <Button type="submit" disabled={busy} icon={Save}>
        {busy ? "Saving…" : "Save profile"}
      </Button>
      {message ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--ink-muted)" }}>{message}</p>
      ) : null}
    </form>
  );
}
