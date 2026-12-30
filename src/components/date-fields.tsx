import type { CourseEvent, Week } from "@/lib/course";

function DateRow({ id, name, start, end, extra }: { id: string; name: React.ReactNode; start: string; end: string; extra?: string }) {
  return (
    <div className="date-row no-del">
      <span><strong>{name}</strong>{extra && <span className="muted"> {extra}</span>}</span>
      <input type="date" name={`${id}-start`} defaultValue={start} aria-label={`${name}, first day`} required />
      <input type="date" name={`${id}-end`} defaultValue={end} aria-label={`${name}, last day`} required />
    </div>
  );
}
const Top = () => <div className="date-row no-del top" aria-hidden><span /><span>First day</span><span>Last day</span></div>;

export function DateFields({ weeks, events }: { weeks: Week[]; events: CourseEvent[] }) {
  return (
    <>
      <div className="dates">
        <h2>Exams{events.some((e) => e.kind === "holiday") && " and holidays"}</h2>
        <Top />
        {events.map((e) => <DateRow key={e.id} id={`event-${e.id}`} name={e.title} start={e.start_date} end={e.end_date} />)}
      </div>
      <div className="dates" style={{ marginTop: "1.2rem" }}>
        <h2>Weeks</h2>
        <Top />
        {weeks.map((w) => <DateRow key={w.week_no} id={`week-${w.week_no}`} name={`Week ${w.week_no}`} extra={w.title} start={w.start_date} end={w.end_date} />)}
      </div>
    </>
  );
}
