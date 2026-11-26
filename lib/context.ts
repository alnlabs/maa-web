import { MyContextSchema, type MyContext } from "@society/contract";
import { createClient } from "@/lib/supabase/server";

export type { MyContext };

export async function loadMyContext(tenantId?: string | null): Promise<MyContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase.rpc("get_my_context_v1", {
    p_tenant_id: tenantId || null,
  });
  if (error || !data) return null;

  const parsed = MyContextSchema.safeParse(data);
  if (parsed.success) return parsed.data;

  // Soft fallback so a schema drift never looks like "no society"
  const raw = data as Partial<MyContext>;
  if (raw && Array.isArray(raw.memberships) && raw.memberships.length > 0) {
    return {
      user: raw.user || { id: user.id },
      memberships: raw.memberships as MyContext["memberships"],
      active_tenant_id: raw.active_tenant_id ?? raw.memberships[0]?.tenant_id ?? null,
      tenant: raw.tenant ?? null,
      features: raw.features || {},
      permissions: raw.permissions || {},
      labels: raw.labels || {},
      labels_version: raw.labels_version ?? 1,
      is_platform_admin: Boolean(raw.is_platform_admin),
      minimum_app_version: raw.minimum_app_version || "1.0.0",
      support_access: raw.support_access ?? null,
    };
  }
  return null;
}

export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}
