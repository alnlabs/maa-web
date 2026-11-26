import { createClient } from "@/lib/supabase/server";

export type PlatformMfaStatus = {
  currentLevel: "aal1" | "aal2" | null;
  nextLevel: "aal1" | "aal2" | null;
  mfaOk: boolean;
};

/** Server-side AAL check for the platform console shell. */
export async function getPlatformMfaStatus(): Promise<PlatformMfaStatus> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || !data) {
    return { currentLevel: null, nextLevel: null, mfaOk: false };
  }
  const currentLevel = (data.currentLevel as "aal1" | "aal2" | null) ?? null;
  const nextLevel = (data.nextLevel as "aal1" | "aal2" | null) ?? null;
  return {
    currentLevel,
    nextLevel,
    mfaOk: currentLevel === "aal2",
  };
}
