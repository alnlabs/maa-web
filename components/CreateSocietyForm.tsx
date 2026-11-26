"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

const PRESETS = [
  {
    key: "gated_community",
    title: "Gated community",
    body: "Visitors, gate, requests, notices, and dues.",
  },
  {
    key: "small_building",
    title: "Small building",
    body: "Requests, notices, and dues — no gate module.",
  },
] as const;

export function CreateSocietyForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [flatCount, setFlatCount] = useState("");
  const [preset, setPreset] = useState<(typeof PRESETS)[number]["key"]>("gated_community");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/signin?next=/create-society");
        return;
      }

      const { data, error: rpcError } = await supabase.rpc("create_society_v1", {
        p_name: name.trim(),
        p_preset: preset,
        p_address: address.trim() || null,
        p_flat_count: flatCount ? Number(flatCount) : null,
      });
      if (rpcError) throw rpcError;

      const tenantId = (data as { tenant_id?: string })?.tenant_id;
      router.replace(tenantId ? `/admin?tenant=${tenantId}` : "/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create society");
    } finally {
      setBusy(false);
    }
  }

  const fieldStyle: React.CSSProperties = {
    width: "100%",
    minHeight: 44,
    borderRadius: 12,
    border: "1px solid var(--line)",
    padding: "0 12px",
    background: "var(--paper-raised)",
  };

  return (
    <form onSubmit={onSubmit} style={{ display: "grid", gap: 14 }}>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Society name</span>
        <input
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. RV Uddiipta"
          style={fieldStyle}
        />
      </label>

      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Address (optional)</span>
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="City / locality"
          style={fieldStyle}
        />
      </label>

      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Flat count (optional)</span>
        <input
          type="number"
          min={1}
          value={flatCount}
          onChange={(e) => setFlatCount(e.target.value)}
          placeholder="238"
          style={fieldStyle}
        />
      </label>

      <fieldset style={{ border: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
        <legend style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Preset</legend>
        {PRESETS.map((item) => (
          <label
            key={item.key}
            style={{
              display: "grid",
              gap: 4,
              padding: 14,
              borderRadius: 14,
              border: `1px solid ${preset === item.key ? "var(--brand)" : "var(--line)"}`,
              background: preset === item.key ? "rgba(5,150,105,0.08)" : "var(--paper-raised)",
              cursor: "pointer",
            }}
          >
            <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="radio"
                name="preset"
                checked={preset === item.key}
                onChange={() => setPreset(item.key)}
              />
              <strong>{item.title}</strong>
            </span>
            <span style={{ fontSize: 13, color: "var(--ink-muted)", paddingLeft: 24 }}>
              {item.body}
            </span>
          </label>
        ))}
      </fieldset>

      {error ? <p style={{ margin: 0, color: "var(--danger)", fontSize: 14 }}>{error}</p> : null}

      <Button type="submit" icon={Building2} disabled={busy}>
        {busy ? "Creating…" : "Create society"}
      </Button>
    </form>
  );
}
