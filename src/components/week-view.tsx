import Link from "next/link";
import {
  BookOpen, BriefcaseBusiness, CalendarClock, CalendarDays, ClipboardList, Clock, Coffee, Flag, Hammer, HandHelping, Handshake,
  HardHat, Headphones, IdCard, Lightbulb, MessagesSquare, Mic, PenLine, Repeat, Smile, Stethoscope, Sun, TriangleAlert, Umbrella,
  Users, Wrench, type LucideIcon,
} from "lucide-react";
import { dateRange } from "@/lib/dates";
import { eventsInWeek, getWeekContent, type CourseEvent, type Lesson, type Outcome, type Skill, type Week } from "@/lib/course";

export const skillIcons: Record<Skill | "revision", LucideIcon> = {
  listening: Headphones, reading: BookOpen, speaking: Mic, writing: PenLine, grammar: Wrench, revision: Repeat,
};
const unitPictures: Record<number, LucideIcon[]> = {
  1: [Handshake, MessagesSquare, Smile, Coffee],
  2: [BriefcaseBusiness, Stethoscope, Hammer, Users],
  3: [HardHat, TriangleAlert, Wrench, HandHelping],
  4: [IdCard, Users, Smile, MessagesSquare],
  5: [Sun, Clock, BriefcaseBusiness, CalendarClock],
};
const examPicture = [ClipboardList, PenLine, Clock, Flag];
const skillOrder: Skill[] = ["grammar", "listening", "reading", "speaking", "writing"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

const pageText = (pages: string) => `${/[–,]/.test(pages) ? "Pages" : "Page"} ${pages}`;
export const unitText = (units: number[]) =>
  units.length ? `Unit${units.length > 1 ? "s" : ""} ${units.join(" and ")}` : null;

export function EventNotice({ event }: { event: CourseEvent }) {
  const Icon = event.kind === "holiday" ? Umbrella : ClipboardList;
  return (
    <div className={`notice ${event.kind}`}>
      <Icon aria-hidden size="1.8em" />
      <p>
        <strong>{event.title}</strong><br />{dateRange(event.start_date, event.end_date)}
        {event.kind === "holiday" ? ". No class." : event.start_date !== event.end_date && ". Your teacher will tell you your day."}
      </p>
    </div>
  );
}

function LessonCard({ lesson }: { lesson: Lesson }) {
  const Icon = skillIcons[lesson.skill];
  return (
    <li className="lesson">
      <header>
        <Icon aria-hidden size="1.6em" />
        <div><h3>{lesson.title}</h3><span className="muted">{cap(lesson.skill)}</span></div>
        {lesson.pages && <span className="pg"><BookOpen aria-hidden size="1.1em" />{pageText(lesson.pages)}</span>}
      </header>
      <div className="steps">
        <div className="step pre"><b><Lightbulb aria-hidden size="1.2em" />Pre-task</b><p>{lesson.pre_task}</p></div>
        <div className="step do"><b><Users aria-hidden size="1.2em" />Task</b><p>{lesson.task}</p></div>
        <div className="step lang"><b><MessagesSquare aria-hidden size="1.2em" />Language focus</b><p>{lesson.language_focus}</p></div>
      </div>
    </li>
  );
}

type WeekProps = { week: Week; events: CourseEvent[]; label?: string };

export async function WeekView(props: WeekProps) {
  return <WeekDetails {...props} {...await getWeekContent(props.week.week_no)} />;
}

export function WeekDetails({ week, events, label, lessons, outcomes }: WeekProps & { lessons: Lesson[]; outcomes: Outcome[] }) {
  const here = eventsInWeek(week, events);
  const pictures = unitPictures[week.units[0]] ?? examPicture;
  return (
    <>
      <section className="week-top">
        <div>
          <p className="now-tag">{label ? `${label}: ` : ""}Week {week.week_no}</p>
          <h1>{week.title}</h1>
          <p>{week.summary}</p>
          <ul className="facts muted">
            <li><CalendarDays aria-hidden size="1.1em" />{dateRange(week.start_date, week.end_date)}</li>
            {week.pages && <li><BookOpen aria-hidden size="1.1em" />{unitText(week.units)}, {pageText(week.pages).toLowerCase()}</li>}
          </ul>
        </div>
        <div className={`picture ${week.units.length ? "" : "exam"}`} aria-hidden>
          {pictures.map((Icon, i) => <Icon key={i} />)}
        </div>
      </section>
      {here.length > 0 && <section className="stack" aria-label="Important dates">{here.map((e) => <EventNotice key={e.id} event={e} />)}</section>}
      {lessons.length > 0 ? (
        <section className="stack">
          <h2>Lessons</h2>
          <ol className="stack">{lessons.map((l) => <LessonCard key={l.id} lesson={l} />)}</ol>
        </section>
      ) : (
        <p className="notice calm"><Repeat aria-hidden />No new lessons this week. Review your book and your notes.</p>
      )}
      {outcomes.length > 0 && (
        <section className="stack">
          <h2>After this week</h2>
          <div className="goals">
            {skillOrder.map((skill) => {
              const list = outcomes.filter((o) => o.skill === skill);
              const Icon = skillIcons[skill];
              return list.length > 0 && (
                <div key={skill}>
                  <h3><Icon aria-hidden size="1.2em" />{cap(skill)}</h3>
                  <ul>{list.map((o) => <li key={o.code}>{o.can_do}</li>)}</ul>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}

export function WeekCards({ weeks, events, current }: { weeks: Week[]; events: CourseEvent[]; current?: number }) {
  return (
    <ol className="weeks">
      {weeks.map((w) => {
        const here = eventsInWeek(w, events);
        const isNow = w.week_no === current;
        const cls = `week${here.some((e) => e.kind !== "holiday") ? " exam" : ""}${isNow ? " now" : ""}`;
        return (
          <li key={w.week_no}>
            <Link className={cls} href={`/student/week/${w.week_no}`} aria-current={isNow ? "date" : undefined}>
              <span className="no">Week {w.week_no}<span>{dateRange(w.start_date, w.end_date)}</span></span>
              <h3>{w.title}</h3>
              {w.pages && <span className="muted">{pageText(w.pages)}</span>}
              {here.map((e) => (
                <span key={e.id} className={`ev ${e.kind}`}>
                  {e.kind === "holiday" ? <Umbrella aria-hidden size="1.1em" /> : <ClipboardList aria-hidden size="1.1em" />}{e.title}
                </span>
              ))}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
