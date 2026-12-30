import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { FeedbackView } from "@/components/feedback";
import { Nav } from "@/components/nav";
import { Footer, Header } from "@/components/shell";
import { requireRole } from "@/lib/auth";
import { getClassSubmissions, getTutorSettings } from "@/lib/course";
import { timeInOman } from "@/lib/dates";
import { criteria, criterionIds, tasks } from "@/lib/tutor";
import { saveTutor } from "./actions";

export const metadata: Metadata = { title: "Writing tutor" };

export default async function InstructorTutorPage() {
  const profile = await requireRole("instructor");
  const [settings, texts] = await Promise.all([getTutorSettings(), getClassSubmissions()]);
  const areas = criterionIds
    .map((id) => ({ id, count: texts.filter((t) => t.feedback.priorities.some((p) => p.criterion === id)).length }))
    .filter((a) => a.count > 0)
    .sort((a, b) => b.count - a.count);
  return (
    <>
      <Header profile={profile} />
      <Nav role="instructor" />
      <main className="wrap">
        <h1>Writing tutor</h1>
        <section className="panel stack">
          <ActionForm action={saveTutor} button="Save" className="t-settings">
            <label className="t-switch"><input type="checkbox" name="enabled" defaultChecked={settings.enabled} />Tutor is on for students</label>
            <div className="field">
              <label htmlFor="limit">Checks for each student, each day</label>
              <input id="limit" name="limit" type="number" min={1} max={30} defaultValue={settings.daily_limit} required />
            </div>
          </ActionForm>
        </section>
        {texts.length === 0 ? <p>No texts yet. Students&apos; writing and the feedback will appear here.</p> : (
          <>
            <section className="stack">
              <h2>What the class needs to practise</h2>
              <p>Texts read: {texts.length === 200 ? "the last 200" : texts.length}. Each number shows how many need work on that point. The checker finds common mistakes only.</p>
              <ul className="t-areas">
                {areas.map((a) => (
                  <li key={a.id}><span>{criteria[a.id]}</span><div aria-hidden><i style={{ width: `${(100 * a.count) / texts.length}%` }} /></div><b>{a.count}</b></li>
                ))}
              </ul>
            </section>
            <section className="stack">
              <h2>Students&apos; texts</h2>
              <div className="t-list">
                {texts.map((s) => (
                  <details key={s.id}>
                    <summary>
                      <strong>{s.student.full_name}</strong>
                      <span>{tasks[s.task].title}</span>
                      <span className="muted">{[s.student.login_id, s.student.group_name, timeInOman(s.created_at)].filter(Boolean).join(", ")}</span>
                    </summary>
                    <blockquote>{s.body}</blockquote>
                    <FeedbackView item={s} />
                  </details>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
