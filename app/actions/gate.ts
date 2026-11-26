"use server";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

function deviceCookieName(tenantSlug: string) {
  return `maa_gate_device_${tenantSlug.toLowerCase()}`;
}

export async function createGateGuardAction(input: {
  tenantId: string;
  tenantSlug: string;
  displayName: string;
  pin: string;
}): Promise<{ ok: true; guardId: string } | { ok: false; message: string }> {
  const pin = input.pin.trim();
  if (!/^\d{6,8}$/.test(pin)) {
    return { ok: false, message: "PIN must be 6 to 8 digits." };
  }
  if (!input.displayName.trim()) {
    return { ok: false, message: "Enter a guard name." };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: "Please sign in again." };

    const short = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    const loginEmail = `gate.${input.tenantSlug}.${short}@guards.maa.local`.toLowerCase();

    const admin = createAdminClient();
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: loginEmail,
      password: pin,
      email_confirm: true,
      user_metadata: {
        display_name: input.displayName.trim(),
        gate_guard: true,
        tenant_id: input.tenantId,
      },
    });
    if (createError || !created.user) {
      return { ok: false, message: createError?.message || "Could not create gate account." };
    }

    const { data, error } = await supabase.rpc("create_gate_guard_v1", {
      p_tenant_id: input.tenantId,
      p_user_id: created.user.id,
      p_display_name: input.displayName.trim(),
      p_login_email: loginEmail,
      p_pin: pin,
    });
    if (error) {
      await admin.auth.admin.deleteUser(created.user.id);
      return { ok: false, message: error.message };
    }

    return { ok: true, guardId: (data as { id: string }).id };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Could not create guard." };
  }
}

export async function resetGateGuardPinAction(input: {
  tenantId: string;
  guardId: string;
  pin: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const pin = input.pin.trim();
  if (!/^\d{6,8}$/.test(pin)) {
    return { ok: false, message: "PIN must be 6 to 8 digits." };
  }

  try {
    const supabase = await createClient();
    const { data: guards, error: listError } = await supabase.rpc("list_gate_guards_v1", {
      p_tenant_id: input.tenantId,
    });
    if (listError) return { ok: false, message: listError.message };

    const { error } = await supabase.rpc("reset_gate_guard_pin_v1", {
      p_tenant_id: input.tenantId,
      p_guard_id: input.guardId,
      p_pin: pin,
    });
    if (error) return { ok: false, message: error.message };

    // Update auth password so PIN login keeps working
    const admin = createAdminClient();
    const { data: rows } = await admin
      .from("gate_guards")
      .select("user_id")
      .eq("id", input.guardId)
      .eq("tenant_id", input.tenantId)
      .maybeSingle();

    if (rows?.user_id) {
      const { error: pwError } = await admin.auth.admin.updateUserById(rows.user_id, {
        password: pin,
      });
      if (pwError) return { ok: false, message: pwError.message };
    }

    void guards;
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Could not reset PIN." };
  }
}

export async function revokeGateGuardAction(input: {
  tenantId: string;
  guardId: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("revoke_gate_guard_v1", {
      p_tenant_id: input.tenantId,
      p_guard_id: input.guardId,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Could not revoke guard." };
  }
}

export async function gatePinSignInAction(input: {
  tenantSlug: string;
  pin: string;
  shiftGuardName: string;
  deviceFingerprint?: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const pin = input.pin.trim();
  const slug = input.tenantSlug.trim();
  if (!slug) return { ok: false, message: "Enter the society code." };
  if (!/^\d{6,8}$/.test(pin)) return { ok: false, message: "PIN must be 6 to 8 digits." };
  if (!input.shiftGuardName.trim()) {
    return { ok: false, message: "Enter the on-duty guard name." };
  }

  try {
    const cookieStore = await cookies();
    const existingDevice = cookieStore.get(deviceCookieName(slug))?.value;
    const device = input.deviceFingerprint || existingDevice || crypto.randomUUID();

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("begin_gate_pin_login_v1", {
      p_tenant_slug: slug,
      p_pin: pin,
      p_device_fingerprint: device,
      p_shift_guard_name: input.shiftGuardName.trim(),
    });
    if (error) return { ok: false, message: error.message };

    const payload = data as { login_email: string };
    const { error: signError } = await supabase.auth.signInWithPassword({
      email: payload.login_email,
      password: pin,
    });
    if (signError) return { ok: false, message: signError.message };

    cookieStore.set(deviceCookieName(slug), device, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 400,
    });

    return { ok: true };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Gate sign-in failed." };
  }
}
