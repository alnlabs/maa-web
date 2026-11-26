import { redirect } from "next/navigation";
import {
  canAccessPath,
  LABEL_DEFAULTS,
  resolveShell,
  type MyContext,
  type ShellKind,
} from "@society/contract";
import { loadMyContext, requireUser } from "@/lib/context";

export type GuardResult =
  | { ok: true; context: MyContext; shell: ShellKind }
  | { ok: false; reason: "unauthenticated" | "no_access" | "no_context"; homeHref: string };

export async function guardRoute(pathname: string): Promise<GuardResult> {
  const user = await requireUser().catch(() => null);
  if (!user) {
    return { ok: false, reason: "unauthenticated", homeHref: `/signin?next=${encodeURIComponent(pathname)}` };
  }

  const context = await loadMyContext();
  if (!context) {
    return { ok: false, reason: "no_context", homeHref: "/home" };
  }

  const shell = resolveShell(context);

  if (shell === "gate" && !pathname.startsWith("/gate")) {
    return { ok: false, reason: "no_access", homeHref: "/gate" };
  }
  if (shell === "work" && !pathname.startsWith("/work")) {
    return { ok: false, reason: "no_access", homeHref: "/work" };
  }

  if (!canAccessPath(context, pathname)) {
    const homeHref =
      shell === "gate" ? "/gate" : shell === "work" ? "/work" : "/home";
    return { ok: false, reason: "no_access", homeHref };
  }

  return { ok: true, context, shell };
}

/** Redirect helpers for layouts. */
export async function requireRouteAccess(pathname: string) {
  const result = await guardRoute(pathname);
  if (result.ok) return result;

  if (result.reason === "unauthenticated") {
    redirect(result.homeHref);
  }
  redirect(`/no-access?from=${encodeURIComponent(pathname)}&next=${encodeURIComponent(result.homeHref)}`);
}

export function noAccessCopy() {
  return LABEL_DEFAULTS.error_no_access;
}
