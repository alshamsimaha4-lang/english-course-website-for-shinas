"use server";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/actions";
import { requireRole } from "@/lib/auth";
import { getPlan } from "@/lib/course";
import { isIsoDate } from "@/lib/dates";
import { userClient } from "@/lib/supabase";

export async function saveDates(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("instructor");
  const { weeks, events } = await getPlan();
  const read = (key: string, label: string) => {
    const start_date = form.get(`${key}-start`);
    const end_date = form.get(`${key}-end`);
    if (!isIsoDate(start_date) || !isIsoDate(end_date)) throw new Error(`${label}: fill in both dates.`);
    if (end_date < start_date) throw new Error(`${label}: the last day is before the first day.`);
    return { start_date, end_date };
  };
  try {
    const w = weeks.map((x) => ({ week_no: x.week_no, ...read(`week-${x.week_no}`, `Week ${x.week_no}`) }));
    for (let i = 1; i < w.length; i++) {
      if (w[i].start_date <= w[i - 1].end_date) {
        throw new Error(`Week ${w[i].week_no} starts before Week ${w[i - 1].week_no} ends.`);
      }
    }
    const e = events.map((x) => ({ id: x.id, title: x.title, ...read(`event-${x.id}`, x.title) }));
    const { error } = await (await userClient()).rpc("save_dates", { p_weeks: w, p_events: e });
    if (error) throw new Error("The dates were not saved. Please try again.");
    revalidatePath("/", "layout");
    const lost = e.filter((x) => !w.some((y) => x.start_date <= y.end_date && x.end_date >= y.start_date));
    return {
      ok: "Saved. The weekly plan and assessment page are updated." +
        (lost.length ? ` Not inside any week: ${lost.map((x) => x.title).join(", ")}. Please check.` : ""),
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "The dates were not saved." };
  }
}

export async function addHoliday(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("instructor");
  const title = String(form.get("title") ?? "").trim();
  const start_date = form.get("start");
  const end_date = form.get("end") || start_date;
  if (!title || title.length > 80) return { error: "Write a holiday name." };
  if (!isIsoDate(start_date) || !isIsoDate(end_date)) return { error: "Choose the dates." };
  if (end_date < start_date) return { error: "The last day is before the first day." };
  const { error } = await (await userClient())
    .from("events").insert({ kind: "holiday", title, start_date, end_date });
  if (error) return { error: "The holiday was not saved. Please try again." };
  revalidatePath("/", "layout");
  return { ok: `${title} added.` };
}

export async function removeHoliday(id: number) {
  await requireRole("instructor");
  const { error } = await (await userClient()).from("events").delete().eq("id", id).eq("kind", "holiday");
  if (error) throw new Error("The holiday was not removed.");
  revalidatePath("/", "layout");
}
