"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { ensureBrowserNotificationPermission } from "@/lib/visitorRealtime";

/** Opt-in browser alerts + device registry row (FCM later). */
export function EnableVisitorAlerts({ tenantId }: { tenantId: string }) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof Notification === "undefined") return;
    if (Notification.permission === "default") setVisible(true);
  }, []);

  if (!visible) return null;

  async function enable() {
    setBusy(true);
    try {
      const permission = await ensureBrowserNotificationPermission();
      if (permission === "granted") {
        const supabase = createClient();
        const token = `web:${tenantId}:${crypto.randomUUID()}`;
        await supabase.rpc("register_notification_device_v1", {
          p_platform: "web",
          p_token: token,
          p_tenant_id: tenantId,
          p_user_agent: navigator.userAgent.slice(0, 400),
        });
        try {
          localStorage.setItem("maa_web_notify_token", token);
        } catch {
          // ignore
        }
      }
      setVisible(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        display: "flex",
        gap: 12,
        alignItems: "center",
        flexWrap: "wrap",
        padding: "12px 14px",
        borderRadius: 12,
        background: "rgba(5,150,105,0.08)",
        marginBottom: 8,
      }}
    >
      <Bell size={18} style={{ color: "var(--brand-strong)", flexShrink: 0 }} />
      <p style={{ margin: 0, flex: 1, minWidth: 180, fontSize: 14 }}>
        Get a desktop alert when a visitor is waiting at the gate (even if this tab is in the background).
      </p>
      <Button type="button" disabled={busy} onClick={() => void enable()}>
        {busy ? "Enabling…" : "Enable alerts"}
      </Button>
      <Button type="button" variant="ghost" disabled={busy} onClick={() => setVisible(false)}>
        Not now
      </Button>
    </div>
  );
}
