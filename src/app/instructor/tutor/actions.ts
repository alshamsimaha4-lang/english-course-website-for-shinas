"use server";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/actions";
import { requireRole } from "@/lib/auth";
import { userClient } from "@/lib/supabase";

export async function saveTutor(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("instructor");
  const enabled = form.get("enabled") === "on";
  const daily_limit = Number(form.get("limit"));
  if (!Number.isInteger(daily_limit) || daily_limit < 1 || daily_limit > 30) return { error: "Choose a limit from 1 to 30." };
  const { data, error } = await (await userClient()).from("tutor_settings").update({ enabled, daily_limit }).eq("id", 1).select("id");
  if (error || !data.length) return { error: "Not saved. Please try again." };
  revalidatePath("/", "layout");
  return { ok: `Saved. The tutor is ${enabled ? "on" : "off"}.` };
}
