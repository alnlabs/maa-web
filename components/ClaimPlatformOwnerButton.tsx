"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

export function ClaimPlatformOwnerButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function claim() {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("claim_platform_owner_v1");
      if (error) throw error;
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not claim.");
      setBusy(false);
    }
  }

  return (
    <div>
      <Button type="button" disabled={busy} onClick={() => void claim()}>
        {busy ? "Claiming…" : "Claim platform owner"}
      </Button>
      {message ? (
        <p style={{ margin: "12px 0 0", color: "var(--danger)", fontSize: 13 }}>{message}</p>
      ) : null}
    </div>
  );
}
