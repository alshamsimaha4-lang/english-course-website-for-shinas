import type { Metadata } from "next";
import { Award } from "lucide-react";
import { StudentPage } from "@/components/student-page";
import { requireRole } from "@/lib/auth";
import { getComponents, getPlan, getSettings } from "@/lib/course";
import { dateRange } from "@/lib/dates";

export const metadata: Metadata = { title: "Assessment" };

export default async function AssessmentPage() {
  await requireRole("student");
  const [components, { events }, settings] = await Promise.all([getComponents(), getPlan(), getSettings()]);
  const main = components.filter((c) => !c.parent_id);
  return (
    <StudentPage>
      <section className="stack">
        <h1>Your marks: 100%</h1>
        <div className="bar" aria-hidden>
          {main.map((c) => <span key={c.id} className={`c-${c.id}`} style={{ flex: c.weight }}>{c.weight}</span>)}
        </div>
        <p className="msg good"><Award aria-hidden size="1.6em" /><span>You need <strong>{settings.pass_mark}%</strong> in total to pass.</span></p>
      </section>
      <ul className="marks">
        {main.map((c) => {
          const parts = components.filter((p) => p.parent_id === c.id);
          return (
            <li key={c.id} className="mark">
              <span className={`w c-${c.id}`}>{c.weight}%</span>
              <div>
                <h2>{c.title}</h2>
                <p>{c.covers}. {c.details}.</p>
                {events.filter((e) => e.component_id === c.id).map((e) => (
                  <p key={e.id} className="when">{e.kind === "makeup" ? "Make-up: " : ""}{dateRange(e.start_date, e.end_date)}</p>
                ))}
                {parts.length > 0 && (
                  <ul className="parts">
                    {parts.map((p) => <li key={p.id}><strong>{p.weight}</strong><span><strong>{p.title}</strong><br />{p.covers}. {p.details}.</span></li>)}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="muted">CA = continuous assessment. LEE = Level Exit Exam.</p>
    </StudentPage>
  );
}
