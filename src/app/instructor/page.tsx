import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { DateFields } from "@/components/date-fields";
import { Nav } from "@/components/nav";
import { Footer, Header } from "@/components/shell";
import { requireRole } from "@/lib/auth";
import { getPlan } from "@/lib/course";
import { addHoliday, removeHoliday, saveDates } from "./actions";

export const metadata: Metadata = { title: "Dates" };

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
            <DateFields weeks={weeks} events={events} />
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
