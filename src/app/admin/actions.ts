"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

async function requireRoleManager() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("current_user_has_permission", {
    p_permission_key: "roles.manage",
  });

  if (error || data !== true) {
    redirect("/app?error=roles-manage-required");
  }

  return supabase;
}

function complete(message: string): never {
  revalidatePath("/admin");
  redirect(`/admin?message=${encodeURIComponent(message)}`);
}

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function readOptionalText(formData: FormData, name: string): string | null {
  const value = readText(formData, name);
  return value.length > 0 ? value : null;
}

function readPermissionKeys(formData: FormData): string[] {
  const values = formData.getAll("permission_keys");

  return Array.from(
    new Set(
      values.filter(
        (value): value is string => typeof value === "string" && value.length > 0
      )
    )
  );
}

export async function createRoleAction(formData: FormData) {
  const supabase = await requireRoleManager();
  const { error } = await supabase.rpc("create_role", {
    p_key: readText(formData, "key"),
    p_name: readText(formData, "name"),
    p_description: readOptionalText(formData, "description"),
  });

  if (error) {
    complete(error.message);
  }

  complete("Role created.");
}

export async function updateRoleAction(formData: FormData) {
  const supabase = await requireRoleManager();
  const { error } = await supabase.rpc("update_role", {
    p_role_id: readText(formData, "role_id"),
    p_name: readText(formData, "name"),
    p_description: readOptionalText(formData, "description"),
  });

  if (error) {
    complete(error.message);
  }

  complete("Role details updated.");
}

export async function deleteRoleAction(formData: FormData) {
  const supabase = await requireRoleManager();
  const { error } = await supabase.rpc("delete_role", {
    p_role_id: readText(formData, "role_id"),
  });

  if (error) {
    complete(error.message);
  }

  complete("Role deleted.");
}

export async function setRolePermissionsAction(formData: FormData) {
  const supabase = await requireRoleManager();
  const { error } = await supabase.rpc("set_role_permissions", {
    p_role_id: readText(formData, "role_id"),
    p_permission_keys: readPermissionKeys(formData),
  });

  if (error) {
    complete(error.message);
  }

  complete("Role permissions updated.");
}

export async function assignUserRoleAction(formData: FormData) {
  const supabase = await requireRoleManager();
  const { error } = await supabase.rpc("assign_user_role", {
    p_user_id: readText(formData, "user_id"),
    p_role_id: readText(formData, "role_id"),
  });

  if (error) {
    complete(error.message);
  }

  complete("Role assigned.");
}

export async function setUserRoleActiveAction(formData: FormData) {
  const supabase = await requireRoleManager();
  const active = readText(formData, "active") === "true";
  const { error } = await supabase.rpc("set_user_role_active", {
    p_user_id: readText(formData, "user_id"),
    p_role_id: readText(formData, "role_id"),
    p_active: active,
  });

  if (error) {
    complete(error.message);
  }

  complete(active ? "Role assignment enabled." : "Role assignment disabled.");
}

export async function removeUserRoleAction(formData: FormData) {
  const supabase = await requireRoleManager();
  const { error } = await supabase.rpc("remove_user_role", {
    p_user_id: readText(formData, "user_id"),
    p_role_id: readText(formData, "role_id"),
  });

  if (error) {
    complete(error.message);
  }

  complete("Role assignment removed.");
}
