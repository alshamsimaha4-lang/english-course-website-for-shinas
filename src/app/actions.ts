"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getProfile, type Role } from "@/lib/auth";
import { studentEmail } from "@/lib/env";
import { adminClient, userClient } from "@/lib/supabase";

export type FormState = { error?: string; ok?: string } | null;

export async function login(role: Role, _: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get("id") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const wrong =
    role === "student"
      ? "The ID or password is not correct. Check and try again."
      : "The email or password is not correct. Check and try again.";
  if (!id || !password || password.length > 200) return { error: wrong };

  let email: string;
  if (role === "student") {
    if (!/^[a-z0-9-]{3,20}$/.test(id)) return { error: wrong };
    email = studentEmail(id);
  } else {
    const domain = process.env.INSTRUCTOR_EMAIL_DOMAIN;
    if (!/^[^\s@]{1,64}@[^\s@]{3,190}$/.test(id)) return { error: "Write your full college email." };
    if (domain && !id.endsWith(`@${domain.toLowerCase()}`)) return { error: `Use your college email (@${domain}).` };
    email = id;
  }

  // Netlify sets the first header itself; a visitor can fake the second one.
  const head = await headers();
  const ip = head.get("x-nf-client-connection-ip") || head.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const admin = adminClient();
  const attempt = await admin.rpc("start_login_attempt", { p_key: email, p_ip: ip });
  if (attempt.error) {
    console.error("login attempt check failed:", attempt.error.message);
    return { error: "Login is not working now. Please try again later." };
  }
  if (!attempt.data) return { error: "Too many tries. Wait 15 minutes, or ask your teacher for help." };

  const supabase = await userClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error?.status === 429) return { error: "Many people are logging in. Wait one minute and try again." };
    return { error: wrong };
  }
  const { data: profile } = await supabase
    .from("profiles").select("role, must_change_password").eq("id", data.user.id).maybeSingle();
  if (profile?.role !== role) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: wrong };
  }
  await admin.from("login_attempts").delete().eq("login_key", email).eq("ip", ip);
  redirect(profile.must_change_password ? "/change-password" : `/${role}`);
}

export async function logout() {
  await (await userClient()).auth.signOut({ scope: "local" });
  redirect("/");
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const profile = await getProfile();
  if (!profile) redirect("/");
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Use 8 or more letters and numbers." };
  if (password.length > 72) return { error: "Use fewer than 72 letters and numbers." };
  if (password.toLowerCase().includes(profile.login_id.toLowerCase())) return { error: "Do not use your ID in your password." };
  if (password !== form.get("confirm")) return { error: "The two passwords are different. Try again." };

  const { error } = await (await userClient()).auth.updateUser({ password });
  if (error) {
    return {
      error: error.code === "same_password"
        ? "This is your old password. Choose a new one."
        : "This password was not accepted. Try a longer one.",
    };
  }
  const { error: flagError } = await adminClient()
    .from("profiles").update({ must_change_password: false }).eq("id", profile.id);
  if (flagError) return { error: "Please try again." };
  redirect(`/${profile.role}`);
}
