import { useEffect, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { AArrowUp, ArrowLeft, ArrowRight, CalendarDays, Copy, Download, Maximize, Trash2 } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { AssessmentView } from "@/components/assessment-view";
import { DateFields } from "@/components/date-fields";
import { FeedbackView } from "@/components/feedback";
import { Games } from "@/components/games";
import { Nav } from "@/components/nav";
import { Rubric } from "@/components/rubric";
import { Footer, svcLogo } from "@/components/shell";
import { Tutor } from "@/components/tutor";
import { WeekCards, WeekDetails } from "@/components/week-view";
import { currentWeek, type Week } from "@/lib/course";
import { isIsoDate, timeInOman, todayInOman } from "@/lib/dates";
import { readDates } from "@/lib/dates-form";
import { criteria, tasks, type Submission } from "@/lib/tutor";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { download, getCourse, getTexts, isTeacher, removeText, setDates, subscribe } from "./store";

const useCourse = () => useSyncExternalStore(subscribe, getCourse);

function Head() {
  const [big, setBig] = useState(false);
  const toggle = () => { document.documentElement.classList.toggle("big", !big); setBig(!big); };
  const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); };
  return (
    <header>
      <div className="stripe" />
      <div className="head"><div className="wrap head-in">
        <Image src={svcLogo} alt="Shinas Vocational College" />
        <div className="head-text"><strong>Level One English</strong><span>{isTeacher ? "Teacher copy" : getCourse().settings.term}</span></div>
        <div className="tools">
          {isTeacher && <Link className="btn plain" href="/dates"><CalendarDays aria-hidden size="1.2em" /><span className="btn-text">Dates</span></Link>}
          <button className="btn plain" onClick={toggle} aria-pressed={big}><AArrowUp aria-hidden size="1.3em" /><span className="btn-text">Big text</span></button>
          {document.fullscreenEnabled && <button className="btn plain" onClick={full}><Maximize aria-hidden size="1.2em" /><span className="btn-text">Full screen</span></button>}
        </div>
      </div></div>
    </header>
  );
}

function WeekPart({ week, label }: { week: Week; label?: string }) {
  const { events, lessons, outcomes } = useCourse();
  const list = lessons.filter((l) => l.week_no === week.week_no);
  const used = new Set(list.flatMap((l) => l.outcomes));
  return <WeekDetails week={week} events={events} label={label} lessons={list} outcomes={outcomes.filter((o) => used.has(o.code))} />;
}

function Plan() {
  const { weeks, events } = useCourse();
  const today = todayInOman();
  const now = currentWeek(weeks, today);
  return (
    <>
      {now ? <WeekPart week={now} label={now.start_date <= today ? "This week" : "Next"} /> : <h1>The term is finished. Well done!</h1>}
      <section className="stack">
        <h2>All weeks</h2>
        <p className="muted">Choose a week. Red weeks have an exam.</p>
        <WeekCards weeks={weeks} events={events} current={now?.week_no} />
      </section>
    </>
  );
}

function WeekPage({ i }: { i: number }) {
  const { weeks } = useCourse();
  const prev = weeks[i - 1], next = weeks[i + 1];
  return (
    <>
      <WeekPart week={weeks[i]} />
      <nav className="pager" aria-label="Weeks">
        {prev && <Link className="btn plain" href={`/student/week/${prev.week_no}`}><ArrowLeft aria-hidden size="1.2em" />Week {prev.week_no}</Link>}
        <Link className="btn plain" href="/student">All weeks</Link>
        {next && <Link className="btn plain" href={`/student/week/${next.week_no}`}>Week {next.week_no}<ArrowRight aria-hidden size="1.2em" /></Link>}
      </nav>
    </>
  );
}

const asText = (s: Submission) => [
  `${tasks[s.task].title} (${timeInOman(s.created_at)})`, "", s.body, "",
  ...(s.feedback.priorities.length ? ["Work on this first:", ...s.feedback.priorities.map((p, i) => `${i + 1}. ${criteria[p.criterion]}: ${p.quote ? `“${p.quote}” ` : ""}${p.hint}`)] : []),
].join("\n");

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const box = document.createElement("textarea");
    box.value = text;
    document.body.append(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  }
}

function MyText({ item }: { item: Submission }) {
  const [note, setNote] = useState("");
  return (
    <details>
      <summary><strong>{tasks[item.task].title}</strong><span className="muted">{timeInOman(item.created_at)}</span></summary>
      <blockquote>{item.body}</blockquote>
      <div className="t-actions" style={{ marginBottom: "1rem" }}>
        <button className="btn" onClick={async () => setNote(await copy(asText(item)) ? "Copied. Paste it in Teams." : "Select the text and copy it.")}><Copy aria-hidden size="1.2em" />Copy for my teacher</button>
        <button className="btn plain" onClick={() => { if (confirm("Delete this text?")) removeText(item.id); }}><Trash2 aria-hidden size="1.2em" />Delete</button>
        <span role="status">{note}</span>
      </div>
      <FeedbackView item={item} />
    </details>
  );
}

function TutorPage() {
  const { rubric } = useCourse();
  const mine = useSyncExternalStore(subscribe, getTexts);
  return (
    <>
      <div className="stack">
        <h1>Writing tutor</h1>
        <p>Write a text. Get ideas to make it better. Your texts stay on this device. Your teacher cannot see them until you send them.</p>
      </div>
      <Tutor />
      {mine.length > 0 && (
        <section className="stack">
          <h2>My texts</h2>
          <p className="muted">Is this a shared computer? Delete your texts when you finish.</p>
          <div className="t-list">{mine.map((s) => <MyText key={s.id} item={s} />)}</div>
        </section>
      )}
      <Rubric rubric={rubric} />
    </>
  );
}

function DatesPage() {
  const { weeks, events, saved } = useCourse();
  const holidays = events.filter((e) => e.kind === "holiday");
  return (
    <>
      <section className="stack">
        <h1>Course dates</h1>
        <p>1. Change the dates and save. 2. Download a new student copy. 3. Send it to your students on Teams.</p>
      </section>
      <div className="panel">
        <ActionForm button="Save all dates" className="stack" barClass="savebar" action={async (_, form) => {
          try {
            const next = readDates(form, weeks, events);
            setDates(weeks.map((w, i) => ({ ...w, ...next.weeks[i] })), events.map((e, i) => ({ ...e, ...next.events[i] })));
            return { ok: `Saved. Now download a new student copy.${next.warning}` };
          } catch (e) { return { error: e instanceof Error ? e.message : "The dates were not saved." }; }
        }}>
          <DateFields key={saved} weeks={weeks} events={events} />
        </ActionForm>
      </div>
      <section className="panel stack">
        <h2>Add a holiday</h2>
        <ActionForm button="Add" className="holiday-form" clearOnSave action={async (_, form) => {
          const title = String(form.get("title") ?? "").trim(), start_date = form.get("start"), end_date = form.get("end") || start_date;
          if (!title) return { error: "Write a holiday name." };
          if (!isIsoDate(start_date) || !isIsoDate(end_date)) return { error: "Choose the dates." };
          if (end_date < start_date) return { error: "The last day is before the first day." };
          const id = Math.max(0, ...events.map((e) => e.id)) + 1;
          setDates(weeks, [...events, { id, kind: "holiday", title, component_id: null, start_date, end_date }]);
          return { ok: `${title} added.` };
        }}>
          <div className="field"><label htmlFor="h-title">Name</label><input id="h-title" name="title" maxLength={80} required /></div>
          <div className="field"><label htmlFor="h-start">First day</label><input id="h-start" name="start" type="date" required /></div>
          <div className="field"><label htmlFor="h-end">Last day</label><input id="h-end" name="end" type="date" /></div>
        </ActionForm>
        {holidays.length > 0 && <ul>{holidays.map((h) => (
          <li key={h.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>{h.title}
            <button className="icon-btn" aria-label={`Remove ${h.title}`} onClick={() => setDates(weeks, events.filter((e) => e.id !== h.id))}><Trash2 aria-hidden /></button>
          </li>
        ))}</ul>}
      </section>
      <section className="panel stack">
        <h2>Download new copies</h2>
        <p>The files go to your Downloads folder, with the dates you saved.</p>
        <div className="t-actions">
          <button className="btn" onClick={() => download(false)}><Download aria-hidden size="1.2em" />Student copy</button>
          <button className="btn plain" onClick={() => download(true)}><Download aria-hidden size="1.2em" />Teacher copy</button>
        </div>
      </section>
    </>
  );
}

function App() {
  const path = usePathname();
  const { weeks, terms, components, events, settings } = useCourse();
  useEffect(() => { scrollTo(0, 0); }, [path]);
  const i = weeks.findIndex((w) => path === `/student/week/${w.week_no}`);
  let page = <Plan />;
  if (i >= 0) page = <WeekPage key={i} i={i} />;
  else if (path === "/student/assessment") page = <AssessmentView components={components} events={events} passMark={settings.pass_mark} />;
  else if (path === "/student/games") page = <Games terms={terms} startUnit={currentWeek(weeks)?.units[0] ?? 1} />;
  else if (path === "/student/tutor") page = <TutorPage />;
  else if (path === "/dates" && isTeacher) page = <DatesPage />;
  return <><Head /><Nav role="student" /><main className="wrap">{page}</main><Footer /></>;
}

createRoot(document.getElementById("root")!).render(<App />);
