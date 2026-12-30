import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { userClient } from "./supabase";

export type Role = "student" | "instructor";
export type Profile = {
  id: string;
  role: Role;
  login_id: string;
  full_name: string;
  group_name: string | null;
  must_change_password: boolean;
};

export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await userClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, login_id, full_name, group_name, must_change_password")
    .eq("id", data.user.id)
    .maybeSingle();
  return profile;
});

/** Call this first in every protected page and action. */
export async function requireRole(role: Role): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect(`/login/${role}`);
  if (profile.must_change_password) redirect("/change-password");
  if (profile.role !== role) redirect(`/${profile.role}`);
  return profile;
}
