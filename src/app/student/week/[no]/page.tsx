import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { StudentPage } from "@/components/student-page";
import { WeekView } from "@/components/week-view";
import { requireRole } from "@/lib/auth";
import { getPlan } from "@/lib/course";

export const metadata: Metadata = { title: "Week" };

export default async function WeekPage({ params }: { params: Promise<{ no: string }> }) {
  await requireRole("student");
  const { no } = await params;
  const { weeks, events } = await getPlan();
  const i = weeks.findIndex((w) => String(w.week_no) === no);
  if (i < 0) notFound();
  const prev = weeks[i - 1];
  const next = weeks[i + 1];
  return (
    <StudentPage>
      <WeekView week={weeks[i]} events={events} />
      <nav className="pager" aria-label="Weeks">
        {prev && <Link className="btn plain" href={`/student/week/${prev.week_no}`}><ArrowLeft aria-hidden size="1.2em" />Week {prev.week_no}</Link>}
        <Link className="btn plain" href="/student">All weeks</Link>
        {next && <Link className="btn plain" href={`/student/week/${next.week_no}`}>Week {next.week_no}<ArrowRight aria-hidden size="1.2em" /></Link>}
      </nav>
    </StudentPage>
  );
}
