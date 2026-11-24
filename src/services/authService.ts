import { supabase } from "@/lib/supabaseClient";
import type { Profile } from "@/types";

async function loadProfile(userId: string, email: string): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, organisation_id, full_name, role")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) {
    await supabase.auth.signOut();
    throw new Error("Your account has no profile. Contact an administrator.");
  }
  return {
    id: data.id,
    email,
    fullName: data.full_name,
    role: data.role,
    organisationId: data.organisation_id,
  };
}

export async function login(email: string, password: string): Promise<Profile> {
  if (!email.trim() || !password.trim()) {
    throw new Error("Enter your email and password to continue.");
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error || !data.user) {
    throw new Error(
      error?.message === "Invalid login credentials"
        ? "Incorrect email or password."
        : (error?.message ?? "Sign-in failed. Please try again."),
    );
  }
  return loadProfile(data.user.id, data.user.email ?? email);
}

export async function getCurrentProfile(): Promise<Profile | null> {
  if (typeof window === "undefined") return null;
  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    return await loadProfile(user.id, user.email ?? "");
  } catch {
    return null;
  }
}

export async function logout(): Promise<void> {
  await supabase.auth.signOut();
}
