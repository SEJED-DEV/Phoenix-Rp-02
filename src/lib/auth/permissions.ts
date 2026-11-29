import { getAuthenticatedUser } from "@/lib/auth/user";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function userHasPermission(permissionKey: string): Promise<boolean> {
  await getAuthenticatedUser();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("current_user_has_permission", {
    p_permission_key: permissionKey,
  });

  if (error) {
    return false;
  }

  return data === true;
}
