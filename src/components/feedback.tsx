import { Lightbulb, ListChecks, PencilLine, ThumbsUp, Wrench } from "lucide-react";
import { countWords, criteria, criterionIds, tasks, type Submission } from "@/lib/tutor";

export function FeedbackView({ item }: { item: Submission }) {
  const { feedback: f } = item;
  const { words: range, sentences: wanted } = tasks[item.task];
  const words = countWords(item.body);
  const wrongLength = range && (words < range[0] || words > range[1]);
  return (
    <div className="fb">
      {!f.in_english && <p className="notice">Please write in English.</p>}
      {wrongLength && <p className="notice calm">You wrote {words} words. The task asks for {range[0]}–{range[1]} words.</p>}
      {wanted && f.sentences < wanted && <p className="notice calm">You wrote {f.sentences} {f.sentences === 1 ? "sentence" : "sentences"}. The task asks for {wanted}.</p>}
      {f.strengths.length > 0 && <section className="fb-good">
        <h3><ThumbsUp aria-hidden />Two good things</h3>
        <ul>{f.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
      </section>}
      <section>
        <h3><ListChecks aria-hidden />Your writing, point by point</h3>
        <dl>{criterionIds.map((c) => <div key={c}><dt>{criteria[c]}</dt><dd>{f.criteria[c]}</dd></div>)}</dl>
      </section>
      {f.priorities.length > 0 && (
        <section className="fb-fix">
          <h3><Wrench aria-hidden />Work on this first</h3>
          <ol>
            {f.priorities.map((p, i) => (
              <li key={i}>
                <strong>{criteria[p.criterion]}</strong>
                {p.quote && <q>{p.quote}</q>}
                <p>{p.hint}</p>
                {p.example && <p className="fb-eg"><Lightbulb aria-hidden size="1.2em" /><span><span className="muted">Example: </span>{p.example}</span></p>}
              </li>
            ))}
          </ol>
        </section>
      )}
      <section className="fb-next">
        <h3><PencilLine aria-hidden />Do this next</h3>
        <p>{f.follow_up}</p>
      </section>
    </div>
  );
}
