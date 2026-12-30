import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { Nav } from "@/components/nav";
import { Footer, Header } from "@/components/shell";
import { requireRole } from "@/lib/auth";
import { getPlan } from "@/lib/course";
import { addHoliday, removeHoliday, saveDates } from "./actions";

export const metadata: Metadata = { title: "Dates" };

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

export default async function InstructorPage() {
  const profile = await requireRole("instructor");
  const { weeks, events } = await getPlan();
  const holidays = events.filter((e) => e.kind === "holiday");
  return (
    <>
      <Header profile={profile} />
      <Nav role="instructor" />
      <main className="wrap">
        <section className="stack">
          <h1>Course dates</h1>
          <p>Change a date and save. Each exam moves to the correct week for students automatically.</p>
        </section>
        <div className="panel">
          <ActionForm action={saveDates} button="Save all dates" className="stack" barClass="savebar">
            <div className="dates">
              <h2>Exams{holidays.length > 0 && " and holidays"}</h2>
              <Top />
              {events.map((e) => <DateRow key={e.id} id={`event-${e.id}`} name={e.title} start={e.start_date} end={e.end_date} />)}
            </div>
            <div className="dates" style={{ marginTop: "1.2rem" }}>
              <h2>Weeks</h2>
              <Top />
              {weeks.map((w) => <DateRow key={w.week_no} id={`week-${w.week_no}`} name={`Week ${w.week_no}`} extra={w.title} start={w.start_date} end={w.end_date} />)}
            </div>
          </ActionForm>
        </div>
        <section className="panel stack">
          <h2>Add a holiday</h2>
          <ActionForm action={addHoliday} button="Add" className="holiday-form" clearOnSave>
            <div className="field"><label htmlFor="h-title">Name</label><input id="h-title" name="title" maxLength={80} required /></div>
            <div className="field"><label htmlFor="h-start">First day</label><input id="h-start" name="start" type="date" required /></div>
            <div className="field"><label htmlFor="h-end">Last day</label><input id="h-end" name="end" type="date" /></div>
          </ActionForm>
          {holidays.length > 0 && (
            <ul>
              {holidays.map((h) => (
                <li key={h.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  {h.title}
                  <form action={removeHoliday.bind(null, h.id)}>
                    <button className="icon-btn" aria-label={`Remove ${h.title}`}><Trash2 aria-hidden /></button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
