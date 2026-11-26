import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/env";

/** Service-role client for trusted server actions only. Never import in client components. */
export function createAdminClient() {
  const { url } = getSupabaseConfig();
  const secret =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !secret) {
    throw new Error("Supabase admin is not configured");
  }
  return createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
