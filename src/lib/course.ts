import "server-only";
import { cache } from "react";
import { todayInOman } from "./dates";
import type { Term } from "./games";
import { userClient } from "./supabase";
import type { RubricBand, Submission } from "./tutor";

export type Skill = "grammar" | "listening" | "reading" | "speaking" | "writing";
export type Week = { week_no: number; title: string; summary: string; units: number[]; pages: string | null; start_date: string; end_date: string };
export type Lesson = { id: number; week_no: number; position: number; title: string; skill: Skill | "revision"; pages: string | null; pre_task: string; task: string; language_focus: string; outcomes: string[] };
export type Outcome = { code: string; skill: Skill; can_do: string };
export type CourseEvent = { id: number; kind: "exam" | "makeup" | "holiday"; title: string; component_id: string | null; start_date: string; end_date: string };
export type Component = { id: string; position: number; parent_id: string | null; title: string; weight: number; covers: string; details: string };
export type Settings = { title: string; college: string; term: string; coursebook: string; level: string; hours_per_week: number; pass_mark: number; instructor_name: string };

function rows<T>(result: { data: unknown; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

export const getSettings = cache(async () =>
  rows<Settings>(await (await userClient()).from("course_settings").select("*").single()));

export const getPlan = cache(async () => {
  const db = await userClient();
  const [weeks, events] = await Promise.all([
    db.from("weeks").select("*").order("week_no"),
    db.from("events").select("*").order("start_date").order("id"),
  ]);
  return { weeks: rows<Week[]>(weeks), events: rows<CourseEvent[]>(events) };
});

export async function getWeekContent(weekNo: number) {
  const db = await userClient();
  const [lessons, outcomes] = await Promise.all([
    db.from("lessons").select("*").eq("week_no", weekNo).order("position"),
    db.from("outcomes").select("*"),
  ]);
  const list = rows<Lesson[]>(lessons);
  const used = new Set(list.flatMap((l) => l.outcomes));
  return { lessons: list, outcomes: rows<Outcome[]>(outcomes).filter((o) => used.has(o.code)) };
}

export async function getComponents() {
  return rows<Component[]>(await (await userClient()).from("assessment_components").select("*").order("position"));
}

export async function getTerms() {
  return rows<Term[]>(await (await userClient()).from("terms").select("id, unit, word, kind, definition").order("unit").order("id"));
}

/** Exams are placed by date, so changing a date moves the exam to the right week. */
export const eventsInWeek = (week: Week, events: CourseEvent[]) =>
  events.filter((e) => e.start_date <= week.end_date && e.end_date >= week.start_date);

/** On Friday and Saturday this is the coming week. After the term it is null. */
export function currentWeek(weeks: Week[], today = todayInOman()) {
  return weeks.find((w) => w.end_date >= today) ?? null;
}

export async function getRubric() {
  return rows<RubricBand[]>(await (await userClient()).from("writing_rubric").select("*").order("mark", { ascending: false }));
}

export async function getTutorSettings() {
  return rows<{ enabled: boolean; daily_limit: number }>(await (await userClient()).from("tutor_settings").select("enabled, daily_limit").single());
}

/** A student gets only their own texts. The database rules make sure of it. */
export async function getMySubmissions(studentId: string) {
  return rows<Submission[]>(await (await userClient()).from("submissions")
    .select("id, task, body, feedback, created_at")
    .eq("student_id", studentId).order("created_at", { ascending: false }).limit(50));
}

export type ClassSubmission = Submission & { student: { full_name: string; login_id: string; group_name: string | null } };
export async function getClassSubmissions() {
  return rows<ClassSubmission[]>(await (await userClient()).from("submissions")
    .select("id, task, body, feedback, created_at, student:profiles(full_name, login_id, group_name)")
    .order("created_at", { ascending: false }).limit(200));
}
