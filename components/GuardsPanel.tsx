"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { KeyRound, Shield, ShieldOff } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconBadge } from "@/components/ui/Icon";
import {
  createGateGuardAction,
  resetGateGuardPinAction,
  revokeGateGuardAction,
} from "@/app/actions/gate";
import { errorMessage, mapRpcError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

type GuardRow = {
  id: string;
  display_name: string;
  status: string;
  device_bound: boolean;
  locked_until?: string | null;
  last_shift_name?: string | null;
  created_at: string;
};

export function GuardsPanel({
  tenantId,
  tenantSlug,
}: {
  tenantId: string;
  tenantSlug: string;
}) {
  const [rows, setRows] = useState<GuardRow[]>([]);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [resetPin, setResetPin] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("list_gate_guards_v1", {
        p_tenant_id: tenantId,
      });
      if (error) throw error;
      setRows(Array.isArray(data) ? (data as GuardRow[]) : []);
    } catch (err) {
      setMessage(errorMessage(mapRpcError(err)));
    }
  }, [tenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createGuard() {
    setBusy(true);
    setMessage(null);
    const result = await createGateGuardAction({
      tenantId,
      tenantSlug,
      displayName: name,
      pin,
    });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setName("");
    setPin("");
    setMessage("Guard account created. Share the PIN with the desk (shown only now in your notes).");
    await load();
  }

  async function resetPinFor(id: string) {
    const nextPin = (resetPin[id] || "").trim();
    setBusy(true);
    setMessage(null);
    const result = await resetGateGuardPinAction({
      tenantId,
      guardId: id,
      pin: nextPin,
    });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setResetPin((prev) => ({ ...prev, [id]: "" }));
    setMessage("PIN reset and device binding cleared.");
    await load();
  }

  async function revoke(id: string) {
    setBusy(true);
    setMessage(null);
    const result = await revokeGateGuardAction({ tenantId, guardId: id });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    await load();
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card style={{ padding: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <IconBadge icon={Shield} size={36} />
          <div>
            <strong style={{ display: "block" }}>Add gate guard</strong>
            <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>
              PIN is 6–8 digits. Bound to the first device that signs in. Society code:{" "}
              <strong>{tenantSlug}</strong>
            </span>
          </div>
        </div>
        <div style={{ display: "grid", gap: 10, maxWidth: 420 }}>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Guard label
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Main gate pad"
              style={inputStyle}
            />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            PIN
            <input
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
              inputMode="numeric"
              placeholder="6–8 digits"
              style={inputStyle}
            />
          </label>
          <Button type="button" icon={KeyRound} disabled={busy} onClick={() => void createGuard()}>
            Create gate account
          </Button>
          {message ? (
            <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: 13 }}>{message}</p>
          ) : null}
        </div>
      </Card>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        {rows.length === 0 ? (
          <p style={{ margin: 0, padding: 16, color: "var(--ink-muted)" }}>No gate accounts yet.</p>
        ) : (
          rows.map((row, idx) => (
            <div
              key={row.id}
              style={{
                padding: "12px 14px",
                borderTop: idx === 0 ? "none" : "1px solid var(--line)",
                display: "grid",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <strong>{row.display_name}</strong>
                  <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                    <Badge tone={row.status === "active" ? "success" : "danger"}>{row.status}</Badge>
                    <Badge tone={row.device_bound ? "neutral" : "warning"}>
                      {row.device_bound ? "Device bound" : "No device yet"}
                    </Badge>
                    {row.last_shift_name ? (
                      <Badge tone="neutral">Last: {row.last_shift_name}</Badge>
                    ) : null}
                  </div>
                </div>
                {row.status === "active" ? (
                  <Button
                    type="button"
                    variant="ghost"
                    icon={ShieldOff}
                    disabled={busy}
                    onClick={() => void revoke(row.id)}
                  >
                    Revoke
                  </Button>
                ) : null}
              </div>
              {row.status === "active" ? (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "end" }}>
                  <label style={{ display: "grid", gap: 4, fontSize: 12, fontWeight: 600, flex: 1, minWidth: 140 }}>
                    New PIN
                    <input
                      value={resetPin[row.id] || ""}
                      onChange={(e) =>
                        setResetPin((prev) => ({
                          ...prev,
                          [row.id]: e.target.value.replace(/\D/g, "").slice(0, 8),
                        }))
                      }
                      inputMode="numeric"
                      style={inputStyle}
                    />
                  </label>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => void resetPinFor(row.id)}
                  >
                    Reset PIN
                  </Button>
                </div>
              ) : null}
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

const inputStyle: CSSProperties = {
  minHeight: 44,
  padding: "8px 12px",
  borderRadius: 10,
  border: "1px solid var(--line)",
  fontSize: 15,
  fontWeight: 500,
};
