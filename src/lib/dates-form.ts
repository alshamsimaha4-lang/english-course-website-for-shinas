import type { CourseEvent, Week } from "./course";
import { isIsoDate } from "./dates";

/** Reads and checks the dates form. Throws an Error with a message for the instructor. */
export function readDates(form: FormData, weeks: Week[], events: CourseEvent[]) {
  const read = (key: string, label: string) => {
    const start_date = form.get(`${key}-start`);
    const end_date = form.get(`${key}-end`);
    if (!isIsoDate(start_date) || !isIsoDate(end_date)) throw new Error(`${label}: fill in both dates.`);
    if (end_date < start_date) throw new Error(`${label}: the last day is before the first day.`);
    return { start_date, end_date };
  };
  const w = weeks.map((x) => ({ week_no: x.week_no, ...read(`week-${x.week_no}`, `Week ${x.week_no}`) }));
  for (let i = 1; i < w.length; i++) {
    if (w[i].start_date <= w[i - 1].end_date) {
      throw new Error(`Week ${w[i].week_no} starts before Week ${w[i - 1].week_no} ends.`);
    }
  }
  const e = events.map((x) => ({ id: x.id, title: x.title, ...read(`event-${x.id}`, x.title) }));
  const lost = e.filter((x) => !w.some((y) => x.start_date <= y.end_date && x.end_date >= y.start_date));
  const warning = lost.length ? ` Not inside any week: ${lost.map((x) => x.title).join(", ")}. Please check.` : "";
  return { weeks: w, events: e, warning };
}
