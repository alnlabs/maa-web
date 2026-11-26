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

export function SocietySettingsForm({
  tenantId,
  initialName,
  initialAddress,
  initialPhone,
  initialEmail,
  slug,
  preset,
  state,
}: {
  tenantId: string;
  initialName: string;
  initialAddress: string;
  initialPhone: string;
  initialEmail: string;
  slug: string;
  preset: string | null;
  state: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [address, setAddress] = useState(initialAddress);
  const [phone, setPhone] = useState(initialPhone);
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("update_society_profile_v1", {
        p_tenant_id: tenantId,
        p_name: name.trim(),
        p_address: address.trim() || null,
        p_office_phone: phone.trim() || null,
        p_office_email: email.trim() || null,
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
    <form onSubmit={(e) => void onSubmit(e)} style={{ display: "grid", gap: 14, maxWidth: 480 }}>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Society name</span>
        <input
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={fieldStyle}
        />
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Address</span>
        <textarea
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          rows={3}
          style={{ ...fieldStyle, minHeight: 88, padding: 12, resize: "vertical" }}
        />
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Office phone</span>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          style={fieldStyle}
        />
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Office email</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={fieldStyle}
        />
      </label>

      <dl
        style={{
          margin: 0,
          display: "grid",
          gap: 8,
          fontSize: 13,
          color: "var(--ink-muted)",
          padding: 12,
          borderRadius: 12,
          border: "1px solid var(--line)",
          background: "var(--paper)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <dt>Slug</dt>
          <dd style={{ margin: 0, fontFamily: "ui-monospace, monospace" }}>{slug}</dd>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <dt>Preset</dt>
          <dd style={{ margin: 0 }}>{preset ? preset.replaceAll("_", " ") : "—"}</dd>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <dt>State</dt>
          <dd style={{ margin: 0 }}>{state}</dd>
        </div>
      </dl>

      <Button type="submit" disabled={busy} icon={Save}>
        {busy ? "Saving…" : "Save profile"}
      </Button>
      {message ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--ink-muted)" }}>{message}</p>
      ) : null}
    </form>
  );
}
