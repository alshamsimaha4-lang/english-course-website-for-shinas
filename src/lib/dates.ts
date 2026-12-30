/** Dates are plain YYYY-MM-DD text, so time zones never move an exam by a day. */
const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(new Date(`${iso}T00:00:00Z`));

export const dayInOman = (moment: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Muscat" }).format(new Date(moment));
export const todayInOman = () => dayInOman(new Date());

export const longDate = (iso: string) => fmt(iso, { weekday: "long", day: "numeric", month: "long" });

/** For a moment in time, such as when a text was sent. */
export const timeInOman = (moment: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Muscat", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(moment));

export function dateRange(start: string, end: string) {
  if (start === end) return longDate(start);
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const from = fmt(start, sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" });
  return `${from}–${fmt(end, { day: "numeric", month: "short" })}`;
}

export const isIsoDate = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) &&
  new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
