import type { Metadata } from "next";
import { PencilLine } from "lucide-react";
import { FeedbackView } from "@/components/feedback";
import { StudentPage } from "@/components/student-page";
import { Tutor } from "@/components/tutor";
import { requireRole } from "@/lib/auth";
import { getMySubmissions, getRubric, getTutorSettings } from "@/lib/course";
import { dayInOman, timeInOman, todayInOman } from "@/lib/dates";
import { tasks } from "@/lib/tutor";

export const metadata: Metadata = { title: "Writing tutor" };

export default async function TutorPage() {
  const profile = await requireRole("student");
  const [rubric, settings, mine] = await Promise.all([getRubric(), getTutorSettings(), getMySubmissions(profile.id)]);
  const today = todayInOman();
  const left = Math.max(0, settings.daily_limit - mine.filter((s) => dayInOman(s.created_at) === today).length);
  return (
    <StudentPage>
      {settings.enabled ? (
        <>
          <div className="stack">
            <h1>Writing tutor</h1>
            <p>Write a text. Get ideas to make it better. Your teacher can see your texts here.</p>
          </div>
          <Tutor left={left} />
        </>
      ) : (
        <div className="empty">
          <PencilLine aria-hidden size="4rem" />
          <h1>The writing tutor is off now</h1>
          <p>Your teacher will tell you when it is ready.</p>
        </div>
      )}
      {mine.length > 0 && (
        <section className="stack">
          <h2>My texts</h2>
          <div className="t-list">
            {mine.map((s) => (
              <details key={s.id}>
                <summary><strong>{tasks[s.task].title}</strong><span className="muted">{timeInOman(s.created_at)}</span></summary>
                <blockquote>{s.body}</blockquote>
                <FeedbackView item={s} />
              </details>
            ))}
          </div>
        </section>
      )}
      <section className="stack">
        <h2>How your teacher marks in-class writing</h2>
        <p>Read your text again. Which mark describes it best?</p>
        <table className="rubric">
          <tbody>
            {rubric.map((b) => <tr key={b.mark}><th scope="row">{b.mark}</th><td><strong>{b.name}</strong><br />{b.description}</td></tr>)}
          </tbody>
        </table>
      </section>
    </StudentPage>
  );
}
