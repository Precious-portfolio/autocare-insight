import { mockProfile } from "./mock/data";
import type { Profile } from "@/types";

const SESSION_KEY = "autocare-insight-session";

export async function login(email: string, password: string): Promise<Profile> {
  await new Promise((resolve) => setTimeout(resolve, 350));
  if (!email.trim() || !password.trim()) throw new Error("Enter your email and password to continue.");
  const normalizedEmail = email.trim().toLowerCase();
  const accountName = normalizedEmail.split("@")[0]?.split(/[._-]/).filter(Boolean) ?? [];
  const fullName = accountName.length ? accountName.map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" ") : mockProfile.fullName;
  const profile = { ...mockProfile, email: normalizedEmail, fullName };
  if (typeof window !== "undefined") window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(profile));
  return profile;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.sessionStorage.getItem(SESSION_KEY);
    return stored ? (JSON.parse(stored) as Profile) : null;
  } catch {
    return null;
  }
}

export async function logout(): Promise<void> {
  if (typeof window !== "undefined") window.sessionStorage.removeItem(SESSION_KEY);
}