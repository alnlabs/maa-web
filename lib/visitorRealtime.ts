"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

type Options = {
  tenantId: string;
  onPendingChange: () => void;
  /** Browser Notification when tab is hidden (permission must already be granted). */
  notifyWhenHidden?: boolean;
};

function flashTitle(name: string) {
  if (typeof document === "undefined") return;
  const base = document.title.replace(/^\(\d+\)\s*/, "").replace(/^Visitor waiting:\s*[^-]+-\s*/, "");
  document.title = `Visitor waiting: ${name} — ${base}`;
  window.setTimeout(() => {
    document.title = base;
  }, 8000);
}

function maybeNotify(name: string, purpose?: string | null) {
  if (typeof window === "undefined" || typeof Notification === "undefined") return;
  if (Notification.permission !== "granted") return;
  if (!document.hidden) return;
  try {
    const n = new Notification("Visitor waiting", {
      body: purpose ? `${name} · ${purpose}` : name,
      tag: "visitor-pending",
    });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    // ignore Notification constructor failures
  }
}

/** Live updates when gate creates a waiting walk-in (or status leaves pending). */
export function useVisitorPendingRealtime({
  tenantId,
  onPendingChange,
  notifyWhenHidden = true,
}: Options) {
  const callbackRef = useRef(onPendingChange);
  callbackRef.current = onPendingChange;

  useEffect(() => {
    if (!tenantId) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`visitors-pending:${tenantId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "visitors",
          filter: `tenant_id=eq.${tenantId}`,
        },
        (payload) => {
          const next = payload.new as { status?: string; name?: string; purpose?: string | null } | null;
          const prev = payload.old as { status?: string } | null;
          const becamePending = next?.status === "pending" && prev?.status !== "pending";
          const leftPending = prev?.status === "pending" && next?.status !== "pending";
          const insertedPending = payload.eventType === "INSERT" && next?.status === "pending";

          if (becamePending || insertedPending || leftPending) {
            callbackRef.current();
          }
          if ((becamePending || insertedPending) && next?.name && notifyWhenHidden) {
            flashTitle(next.name);
            maybeNotify(next.name, next.purpose);
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [tenantId, notifyWhenHidden]);
}

export async function ensureBrowserNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || typeof Notification === "undefined") return "unsupported";
  if (Notification.permission === "granted" || Notification.permission === "denied") {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}
