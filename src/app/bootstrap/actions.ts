"use server";

import { redirect } from "next/navigation";

import { hashBootstrapCode, normalizeBootstrapCode } from "@/lib/auth/bootstrap";
import { getAuthenticatedUser } from "@/lib/auth/user";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function claimOwnerBootstrap(formData: FormData) {
  const code = normalizeBootstrapCode(String(formData.get("code") ?? ""));

  if (code.length < 20 || code.length > 200) {
    redirect("/bootstrap?error=invalid-code");
  }

  const user = await getAuthenticatedUser();
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.rpc("consume_owner_bootstrap", {
    p_code_hash: hashBootstrapCode(code),
    p_user_id: user.id,
  });

  if (error || data !== true) {
    redirect("/bootstrap?error=invalid-code");
  }

  redirect("/app?bootstrap=complete");
}
