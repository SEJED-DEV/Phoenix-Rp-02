import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function isOwnerBootstrapAvailable(): Promise<boolean> {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("owner_bootstrap")
      .select("consumed_at, expires_at")
      .eq("singleton", true)
      .maybeSingle();

    if (error || !data || data.consumed_at) {
      return false;
    }

    return new Date(data.expires_at).getTime() > Date.now();
  } catch {
    return false;
  }
}
