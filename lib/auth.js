import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function requireAuthUser() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Unauthorized");
  }

  return { supabase, authUser: user };
}

export async function getOrCreateAppUser() {
  const { supabase, authUser } = await requireAuthUser();

  const { data: existingUser, error: lookupError } = await supabase
    .from("users")
    .select("*")
    .eq("auth_user_id", authUser.id)
    .maybeSingle();

  if (lookupError) {
    throw new Error("Failed to fetch user profile");
  }

  if (existingUser) {
    return { supabase, appUser: existingUser, authUser };
  }

  const metadata = authUser.user_metadata ?? {};
  const fullName =
    metadata.full_name || metadata.name || authUser.email?.split("@")[0] || "User";

  const { data: newUser, error: createError } = await supabase
    .from("users")
    .insert({
      auth_user_id: authUser.id,
      email: authUser.email,
      name: fullName,
      image_url: metadata.avatar_url || null,
      skills: [],
    })
    .select("*")
    .single();

  if (createError || !newUser) {
    throw new Error("Failed to create user profile");
  }

  return { supabase, appUser: newUser, authUser };
}
