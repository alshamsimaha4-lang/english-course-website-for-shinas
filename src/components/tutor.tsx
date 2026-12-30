"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { Briefcase, Check, FileUp, HardHat, Send, Sun, TriangleAlert, User } from "lucide-react";
import { checkWriting, readWord } from "@/app/student/tutor/actions";
import { countWords, MAX_CHARS, MIN_WORDS, taskIds, tasks, type Submission, type TaskId } from "@/lib/tutor";
import { FeedbackView } from "./feedback";

const icons = { sentences: Briefcase, safety: HardHat, person: User, routine: Sun };

/** The student plans, writes, gets feedback, then corrects the same text and checks it again. */
export function Tutor({ left = Infinity }: { left?: number }) {
  const [task, setTask] = useState<TaskId | null>(null);
  const [text, setText] = useState("");
  const [result, setResult] = useState<Submission | null>(null);
  const [error, setError] = useState("");
  const [checking, startCheck] = useTransition();
  const [reading, startRead] = useTransition();
  const feedbackTitle = useRef<HTMLHeadingElement>(null);
  const words = countWords(text);

  useEffect(() => { if (result) feedbackTitle.current?.focus(); }, [result]);

  const failed = () => setError("There is a problem with the connection. Please try again.");
  const openFile = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setError("");
    if (file.size > 2_000_000) return setError("This file is too big. The limit is 2 MB.");
    const form = new FormData();
    form.set("file", file);
    startRead(async () => {
      try {
        const r = await readWord(form);
        if (r.text) setText(r.text);
        else setError(r.error ?? "I cannot open this file.");
      } catch { failed(); }
    });
  };
  const check = () => {
    if (!task) return;
    setError("");
    const form = new FormData();
    form.set("task", task);
    form.set("text", text);
    startCheck(async () => {
      try {
        const r = await checkWriting(form);
        if (r.result) setResult(r.result);
        else setError(r.error ?? "Please try again.");
      } catch { failed(); }
    });
  };

  return (
    <>
      <section className="stack">
        <h2>1. Choose a task</h2>
        <div className="t-tasks">
          {taskIds.map((id) => {
            const Icon = icons[id];
            return (
              <button key={id} type="button" className={`t-task ${id}`} aria-pressed={task === id} disabled={checking}
                onClick={() => { if (id !== task) { setTask(id); setResult(null); setError(""); } }}>
                <Icon aria-hidden size="2.2rem" strokeWidth={1.7} /><b>{tasks[id].title}</b><span>{tasks[id].unit}</span>
              </button>
            );
          })}
        </div>
      </section>
      {task && (
        <>
          <section className="stack">
            <h2>2. Plan</h2>
            <p>{tasks[task].instruction}</p>
            <ul className="t-plan">{tasks[task].plan.map((q) => <li key={q}><Check aria-hidden size="1.2em" />{q}</li>)}</ul>
          </section>
          <section className="stack">
            <h2><label htmlFor="t-text">3. Write</label></h2>
            <textarea id="t-text" rows={9} value={text} maxLength={MAX_CHARS} lang="en" spellCheck readOnly={checking}
              onChange={(e) => setText(e.target.value)} aria-describedby="t-help" />
            <p id="t-help" className="muted">{words} {words === 1 ? "word" : "words"}. Do not write phone numbers or ID numbers.</p>
            <div className="t-actions">
              <button type="button" className="btn" onClick={check} disabled={checking || reading || left < 1 || words < MIN_WORDS}>
                <Send aria-hidden size="1.2em" />{checking ? "Checking…" : result ? "Check again" : "Check my writing"}
              </button>
              <label className="btn plain t-file">
                <FileUp aria-hidden size="1.2em" />{reading ? "Opening…" : "Open a Word file"}
                <input type="file" className="sr" disabled={checking || reading} onChange={(e) => openFile(e.target)}
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
              </label>
              {left !== Infinity && <span>{left > 0 ? `${left} ${left === 1 ? "check" : "checks"} left today` : "No checks left today. Come back tomorrow."}</span>}
            </div>
            {error && <p role="alert" className="msg bad"><TriangleAlert aria-hidden />{error}</p>}
          </section>
        </>
      )}
      {result && !checking && (
        <section className="stack">
          <h2 ref={feedbackTitle} tabIndex={-1}>4. Read your feedback</h2>
          <FeedbackView item={result} />
          <p><strong>Now correct your text in step 3.</strong> Then check it again.</p>
          <p>This checker finds common mistakes only. It cannot understand your ideas, and it can be wrong. Ask your teacher if you are not sure.</p>
        </section>
      )}
    </>
  );
}
