import type { Metadata } from "next";
import { Puzzle } from "lucide-react";
import { Games } from "@/components/games";
import { StudentPage } from "@/components/student-page";
import { requireRole } from "@/lib/auth";
import { currentWeek, getPlan, getTerms } from "@/lib/course";

export const metadata: Metadata = { title: "Games" };

export default async function GamesPage() {
  await requireRole("student");
  const [terms, { weeks }] = await Promise.all([getTerms(), getPlan()]);
  return (
    <StudentPage>
      {terms.length ? <Games terms={terms} startUnit={currentWeek(weeks)?.units[0] ?? 1} /> : (
        <div className="empty">
          <Puzzle aria-hidden size="4rem" />
          <h1>Word games are coming soon</h1>
          <p>Your teacher is preparing the words.</p>
        </div>
      )}
    </StudentPage>
  );
}
