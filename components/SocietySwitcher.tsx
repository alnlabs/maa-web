"use client";

import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { createClient } from "@/lib/supabase/client";

type MembershipOption = {
  tenant_id: string;
  tenant_name: string;
};

export function SocietySwitcher({
  memberships,
  activeTenantId,
}: {
  memberships: MembershipOption[];
  activeTenantId: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const unique = Array.from(
    new Map(memberships.map((m) => [m.tenant_id, m])).values(),
  );

  if (unique.length < 2) return null;

  async function onChange(tenantId: string) {
    if (!tenantId || tenantId === activeTenantId) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("set_active_tenant_v1", {
        p_tenant_id: tenantId,
      });
      if (error) throw error;
      router.refresh();
    } catch {
      setBusy(false);
    }
  }

  return (
    <label style={{ display: "grid", gap: 2, minWidth: 0 }}>
      <span style={{ fontSize: 10, color: "var(--ink-muted)", fontWeight: 600 }}>Society</span>
      <select
        value={activeTenantId || ""}
        disabled={busy}
        onChange={(e) => void onChange(e.target.value)}
        style={selectStyle}
        aria-label="Switch society"
      >
        {unique.map((m) => (
          <option key={m.tenant_id} value={m.tenant_id}>
            {m.tenant_name}
          </option>
        ))}
      </select>
    </label>
  );
}

const selectStyle: CSSProperties = {
  minHeight: 32,
  maxWidth: 180,
  borderRadius: 8,
  border: "1px solid var(--line)",
  background: "transparent",
  fontSize: 13,
  fontWeight: 600,
  color: "var(--ink)",
};
