import type { RubricBand } from "@/lib/tutor";

export function Rubric({ rubric }: { rubric: RubricBand[] }) {
  return (
    <section className="stack">
      <h2>How your teacher marks in-class writing</h2>
      <p>Read your text again. Which mark describes it best?</p>
      <table className="rubric">
        <tbody>
          {rubric.map((b) => <tr key={b.mark}><th scope="row">{b.mark}</th><td><strong>{b.name}</strong><br />{b.description}</td></tr>)}
        </tbody>
      </table>
    </section>
  );
}
