import type { Metadata } from "next";
import { AssessmentView } from "@/components/assessment-view";
import { StudentPage } from "@/components/student-page";
import { requireRole } from "@/lib/auth";
import { getComponents, getPlan, getSettings } from "@/lib/course";

export const metadata: Metadata = { title: "Assessment" };

export default async function AssessmentPage() {
  await requireRole("student");
  const [components, { events }, settings] = await Promise.all([getComponents(), getPlan(), getSettings()]);
  return (
    <StudentPage>
      <AssessmentView components={components} events={events} passMark={settings.pass_mark} />
    </StudentPage>
  );
}
