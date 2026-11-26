"use client";

import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { gatePinSignInAction } from "@/app/actions/gate";

export function GateLoginForm() {
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [pin, setPin] = useState("");
  const [shiftName, setShiftName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const result = await gatePinSignInAction({
      tenantSlug: slug,
      pin,
      shiftGuardName: shiftName,
    });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    router.replace("/gate");
    router.refresh();
  }

  return (
    <Card style={{ padding: 16, maxWidth: 420 }}>
      <form onSubmit={(e) => void onSubmit(e)} style={{ display: "grid", gap: 12 }}>
        <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
          Society code
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            placeholder="society-slug"
            autoComplete="organization"
            style={inputStyle}
            required
          />
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
          PIN
          <input
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
            inputMode="numeric"
            autoComplete="current-password"
            placeholder="6–8 digits"
            style={inputStyle}
            required
          />
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
          On-duty guard name
          <input
            value={shiftName}
            onChange={(e) => setShiftName(e.target.value)}
            placeholder="Ramesh"
            style={inputStyle}
            required
          />
        </label>
        <Button type="submit" icon={busy ? KeyRound : LogIn} disabled={busy}>
          {busy ? "Signing in…" : "Open gate desk"}
        </Button>
        {message ? (
          <p style={{ margin: 0, color: "var(--danger)", fontSize: 13 }}>{message}</p>
        ) : null}
      </form>
    </Card>
  );
}

const inputStyle: CSSProperties = {
  minHeight: 48,
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid var(--line)",
  fontSize: 16,
  fontWeight: 600,
};
