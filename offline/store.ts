import type { Component, CourseEvent, Lesson, Outcome, Settings, Week } from "@/lib/course";
import type { Term } from "@/lib/games";
import type { RubricBand, Submission } from "@/lib/tutor";

export type Course = {
  settings: Settings; weeks: Week[]; events: CourseEvent[]; lessons: Lesson[]; outcomes: Outcome[];
  components: Component[]; rubric: RubricBand[]; terms: Term[];
  /** When the dates in this file were last changed. */
  saved?: string;
};
type Dates = Pick<Course, "weeks" | "events" | "saved">;

const TEXTS = "level-one-texts";
const DATES = "level-one-teacher-dates";
const MAX_TEXTS = 100;

function read<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
}
/** False when the browser does not allow saving. */
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

const here = document.getElementById("course")!;
const inFile: Course = JSON.parse(here.textContent!);
export const isTeacher = here.dataset.teacher === "yes";

function firstCourse(): Course {
  const dates = isTeacher ? read<Dates>(DATES) : null;
  return dates?.saved && dates.saved > (inFile.saved ?? "") ? { ...inFile, ...dates } : inFile;
}

let course = firstCourse();
let texts: Submission[] = read<Submission[]>(TEXTS) ?? [];
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((f) => f());
export const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export const getCourse = () => course;
export const getTexts = () => texts;

export function setDates(weeks: Week[], events: CourseEvent[]) {
  course = { ...course, weeks, events: [...events].sort((a, b) => a.start_date.localeCompare(b.start_date) || a.id - b.id), saved: new Date().toISOString() };
  write(DATES, { weeks: course.weeks, events: course.events, saved: course.saved });
  changed();
}
export function addText(text: Submission) {
  texts = [text, ...texts].slice(0, MAX_TEXTS);
  write(TEXTS, texts);
  changed();
}
export function removeText(id: number) {
  texts = texts.filter((t) => t.id !== id);
  write(TEXTS, texts);
  changed();
}

/** A new copy of this file, with the dates as they are now. */
export function download(teacher: boolean) {
  const part = (id: string) => document.getElementById(id)!.textContent!;
  const html = window.levelOnePage({ css: part("css"), page: part("page"), app: part("app"), course: JSON.stringify(course), teacher });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  a.download = teacher ? "Level-One-English-TEACHER.html" : "Level-One-English.html";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
declare global {
  interface Window { levelOnePage: (parts: { css: string; page: string; app: string; course: string; teacher: boolean }) => string }
}
