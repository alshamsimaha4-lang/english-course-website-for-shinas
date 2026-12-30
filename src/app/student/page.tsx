import type { Metadata } from "next";
import { StudentPage } from "@/components/student-page";
import { WeekCards, WeekView } from "@/components/week-view";
import { requireRole } from "@/lib/auth";
import { currentWeek, getPlan } from "@/lib/course";
import { todayInOman } from "@/lib/dates";

export const metadata: Metadata = { title: "Weekly plan" };

export default async function WeeklyPlan() {
  await requireRole("student");
  const { weeks, events } = await getPlan();
  const today = todayInOman();
  const now = currentWeek(weeks, today);
  return (
    <StudentPage>
      {now
        ? <WeekView week={now} events={events} label={now.start_date <= today ? "This week" : "Next"} />
        : <h1>The term is finished. Well done!</h1>}
      <section className="stack">
        <h2>All weeks</h2>
        <p className="muted">Choose a week. Red weeks have an exam.</p>
        <WeekCards weeks={weeks} events={events} current={now?.week_no} />
      </section>
    </StudentPage>
  );
}
