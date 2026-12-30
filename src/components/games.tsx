"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Delete, ListChecks, Puzzle, Repeat, Shuffle, Timer, Undo2, X, type LucideIcon } from "lucide-react";
import { canSpell, distractors, pickApart, scramble, shuffle, type Term } from "@/lib/games";

type GameId = "match" | "choose" | "spell" | "speed";
type Result = { right: number; total: number; review: Term[] };
type GameProps = { terms: Term[]; onEnd: (result: Result) => void };

const ROUND = 10;
const PAIRS = 6;
const SECONDS = 60;

const games: { id: GameId; name: string; how: string; Icon: LucideIcon; min: number; use?: (t: Term) => boolean }[] = [
  { id: "match", name: "Match", how: "Match 6 words with their meanings.", Icon: Puzzle, min: PAIRS },
  { id: "choose", name: "Choose", how: "Read the meaning. Choose the word.", Icon: ListChecks, min: ROUND },
  { id: "spell", name: "Spell", how: "Put the letters in order.", Icon: Shuffle, min: ROUND, use: canSpell },
  { id: "speed", name: "60 seconds", how: "Is the meaning right? Be fast!", Icon: Timer, min: 12 },
];

const addTerm = (list: Term[], t: Term) => (list.some((x) => x.id === t.id) ? list : [...list, t]);

function Answer({ ok, term }: { ok: boolean; term: Term }) {
  return (
    <p className={`msg ${ok ? "good" : "bad"}`} role="status">
      {ok ? <Check aria-hidden /> : <X aria-hidden />}
      <span>{ok ? "Correct! " : "Not correct. "}<strong>{term.word}</strong>: {term.definition}</span>
    </p>
  );
}

function Progress({ now, total }: { now: number; total: number }) {
  return (
    <div className="g-progress">
      <span>{now} of {total}</span>
      <div aria-hidden><i style={{ width: `${(now / total) * 100}%` }} /></div>
    </div>
  );
}

function NextButton({ onClick, last }: { onClick: () => void; last: boolean }) {
  return <button className="btn" onClick={onClick} autoFocus>{last ? "See my score" : "Next"}<ArrowRight aria-hidden size="1.2em" /></button>;
}

function MatchGame({ terms, onEnd }: GameProps) {
  const [words] = useState(() => pickApart(terms, PAIRS));
  const [meanings] = useState(() => shuffle(words));
  const [picked, setPicked] = useState<Term | null>(null);
  const [meaning, setMeaning] = useState<Term | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [wrong, setWrong] = useState<[number, number] | null>(null);
  const [review, setReview] = useState<Term[]>([]);

  function check(w: Term | null, m: Term | null) {
    setWrong(null);
    if (!w || !m) { setPicked(w); setMeaning(m); return; }
    setPicked(null);
    setMeaning(null);
    if (w.id === m.id) setDone((d) => [...d, w.id]);
    else { setWrong([w.id, m.id]); setReview((r) => addTerm(r, w)); }
  }
  const finished = done.length === words.length;
  return (
    <div className="stack">
      <Progress now={done.length} total={words.length} />
      <p>Choose a word. Then choose its meaning.</p>
      <div className="g-match">
        <ul aria-label="Words">{words.map((t) => (
          <li key={t.id}><button className={`g-card${done.includes(t.id) ? " ok" : ""}${wrong?.[0] === t.id ? " no" : ""}`} aria-pressed={picked?.id === t.id}
            disabled={done.includes(t.id)} onClick={() => check(t, meaning)}><strong>{t.word}</strong></button></li>
        ))}</ul>
        <ul aria-label="Meanings">{meanings.map((t) => (
          <li key={t.id}><button className={`g-card${done.includes(t.id) ? " ok" : ""}${wrong?.[1] === t.id ? " no" : ""}`} aria-pressed={meaning?.id === t.id}
            disabled={done.includes(t.id)} onClick={() => check(picked, t)}>{t.definition}</button></li>
        ))}</ul>
      </div>
      <div role="status">
        {wrong && <p className="msg bad"><X aria-hidden />Not a match. Try again.</p>}
        {finished && <p className="msg good"><Check aria-hidden />You matched all the words!</p>}
      </div>
      {finished && <div><NextButton last onClick={() => onEnd({ right: words.length - review.length, total: words.length, review })} /></div>}
    </div>
  );
}

function ChooseGame({ terms, onEnd }: GameProps) {
  const [questions] = useState(() => shuffle(terms).slice(0, ROUND).map((term) => ({ term, options: shuffle([term, ...distractors(term, terms, 3)]) })));
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState<Term | null>(null);
  const [review, setReview] = useState<Term[]>([]);
  const { term, options } = questions[at];
  const last = at === questions.length - 1;
  return (
    <div className="stack">
      <Progress now={at + 1} total={questions.length} />
      <p className="g-question">{term.definition}</p>
      <ul className="g-options">{options.map((o) => {
        const mark = answer && (o.id === term.id ? " ok" : o.id === answer.id ? " no" : "");
        return (
          <li key={o.id}><button className={`g-card${mark || ""}`} disabled={!!answer} onClick={() => {
            setAnswer(o);
            if (o.id !== term.id) setReview((r) => addTerm(r, term));
          }}><strong>{o.word}</strong></button></li>
        );
      })}</ul>
      {answer && <>
        <Answer ok={answer.id === term.id} term={term} />
        <div><NextButton key={at} last={last} onClick={() => {
          if (last) return onEnd({ right: questions.length - review.length, total: questions.length, review });
          setAnswer(null);
          setAt(at + 1);
        }} /></div>
      </>}
    </div>
  );
}

function SpellGame({ terms, onEnd }: GameProps) {
  const [questions] = useState(() => shuffle(terms).slice(0, ROUND).map((term) => ({ term, letters: scramble(term.word) })));
  const [at, setAt] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [shown, setShown] = useState(false);
  const [review, setReview] = useState<Term[]>([]);
  const { term, letters } = questions[at];
  const last = at === questions.length - 1;
  const full = used.length === letters.length;
  const ok = full && used.map((i) => letters[i]).join("") === term.word;
  const over = ok || shown;

  function press(i: number) {
    const next = [...used, i];
    setUsed(next);
    if (next.length === letters.length && next.map((n) => letters[n]).join("") !== term.word) {
      setTries(tries + 1);
      setReview((r) => addTerm(r, term));
      if (tries >= 1) setShown(true);
    }
  }
  return (
    <div className="stack">
      <Progress now={at + 1} total={questions.length} />
      <p className="g-question">{term.definition}</p>
      <div className={`g-slots${full ? (ok ? " ok" : " no") : ""}`} role="img" aria-label={`Your word: ${used.map((i) => letters[i]).join(" ") || "empty"}`}>
        {letters.map((_, i) => <span key={i}>{used[i] === undefined ? "" : letters[used[i]]}</span>)}
      </div>
      {!over && <>
        <div className="g-letters">{letters.map((l, i) => (
          <button key={i} className="g-letter" disabled={used.includes(i) || full} onClick={() => press(i)}>{l}</button>
        ))}</div>
        <div className="g-row">
          <button className="btn plain" disabled={!used.length} onClick={() => setUsed(used.slice(0, -1))}><Undo2 aria-hidden size="1.2em" />Back</button>
          <button className="btn plain" disabled={!used.length} onClick={() => setUsed([])}><Delete aria-hidden size="1.2em" />Clear</button>
          <button className="btn plain" onClick={() => { setShown(true); setReview((r) => addTerm(r, term)); }}>Show the word</button>
        </div>
        {full && <p className="msg bad" role="status"><X aria-hidden />Not correct. Hint: it starts with “{term.word[0]}”. Clear and try again.</p>}
      </>}
      {over && <>
        <Answer ok={ok} term={term} />
        <div><NextButton key={at} last={last} onClick={() => {
          if (last) return onEnd({ right: questions.length - review.length, total: questions.length, review });
          setUsed([]);
          setTries(0);
          setShown(false);
          setAt(at + 1);
        }} /></div>
      </>}
    </div>
  );
}

function SpeedGame({ terms, onEnd }: GameProps) {
  // Each word comes once, with its own meaning or the meaning of another word.
  const [cards] = useState(() => shuffle(terms).map((term) => {
    const other = distractors(term, terms, 1)[0];
    return { term, shown: other && Math.random() < 0.5 ? other : term };
  }));
  const [at, setAt] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [lastOk, setLastOk] = useState<{ ok: boolean; term: Term } | null>(null);
  const [right, setRight] = useState(0);
  const [review, setReview] = useState<Term[]>([]);
  const result = useRef<Result>({ right: 0, total: 0, review: [] });
  const end = useRef(onEnd);

  useEffect(() => { result.current = { right, total: at, review }; end.current = onEnd; });
  useEffect(() => {
    const stop = Date.now() + SECONDS * 1000;
    const timer = setInterval(() => {
      const s = Math.max(0, Math.ceil((stop - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { clearInterval(timer); end.current(result.current); }
    }, 250);
    return () => clearInterval(timer);
  }, []);

  function reply(yes: boolean) {
    const { term, shown } = cards[at];
    const ok = yes === (term.id === shown.id);
    const next = { right: right + Number(ok), total: at + 1, review: ok ? review : addTerm(review, term) };
    if (at === cards.length - 1) return onEnd(next);
    setRight(next.right);
    setReview(next.review);
    setLastOk({ ok, term });
    setAt(at + 1);
  }
  const card = cards[at];
  return (
    <div className="stack">
      <div className="g-progress">
        <span className={left <= 10 ? "g-low" : ""}><Timer aria-hidden size="1.1em" /> {left} seconds</span>
        <div aria-hidden><i style={{ width: `${(left / SECONDS) * 100}%` }} /></div>
        <span>{right} right</span>
      </div>
      <div className="g-speed"><strong>{card.term.word}</strong><p>{card.shown.definition}</p></div>
      <div className="g-yesno">
        <button className="btn" onClick={() => reply(true)}><Check aria-hidden />Right meaning</button>
        <button className="btn red" onClick={() => reply(false)}><X aria-hidden />Wrong meaning</button>
      </div>
      <div className="g-last">{lastOk && <Answer ok={lastOk.ok} term={lastOk.term} />}</div>
    </div>
  );
}

function EndScreen({ result, onAgain, onMenu }: { result: Result; onAgain: () => void; onMenu: () => void }) {
  const { right, total, review } = result;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="stack">
      <h2 ref={heading} tabIndex={-1} className="g-score">{total ? `You got ${right} of ${total} right` : "Time is finished"}</h2>
      <p>{!total ? "Try again. Answer as many as you can." : review.length ? "Good work! Review these words. Write them in your vocabulary log." : "Excellent! You know all these words."}</p>
      {review.length > 0 && <dl className="g-review">{review.map((t) => <div key={t.id}><dt>{t.word}</dt><dd>{t.definition}</dd></div>)}</dl>}
      <div className="g-row">
        <button className="btn" onClick={onAgain}><Repeat aria-hidden size="1.2em" />Play again</button>
        <button className="btn plain" onClick={onMenu}>Choose another game</button>
      </div>
    </div>
  );
}

export function Games({ terms, startUnit }: { terms: Term[]; startUnit: number }) {
  const units = [...new Set(terms.map((t) => t.unit))].sort((a, b) => a - b);
  const [unit, setUnit] = useState(units.includes(startUnit) ? startUnit : units[0]);
  const [game, setGame] = useState<GameId | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [round, setRound] = useState(0);
  const unitTerms = terms.filter((t) => t.unit === unit);
  const available = games.map((g) => ({ ...g, terms: g.use ? unitTerms.filter(g.use) : unitTerms })).filter((g) => g.terms.length >= g.min);
  const current = available.find((g) => g.id === game);

  if (current) {
    const Game = { match: MatchGame, choose: ChooseGame, spell: SpellGame, speed: SpeedGame }[current.id];
    return (
      <section className="stack">
        <div className="g-head">
          <h1>{current.name}</h1><span className="muted">Unit {unit}</span>
          {!result && <button className="btn plain" onClick={() => setGame(null)}>Stop</button>}
        </div>
        {result
          ? <EndScreen result={result} onAgain={() => { setResult(null); setRound(round + 1); }} onMenu={() => { setResult(null); setGame(null); }} />
          : <Game key={`${current.id}-${unit}-${round}`} terms={current.terms} onEnd={(r) => { setResult(r); window.scrollTo(0, 0); }} />}
      </section>
    );
  }
  return (
    <>
      <section className="stack">
        <h1>Word games</h1>
        <p id="unit-label">1. Choose a unit.</p>
        <div className="g-units" role="group" aria-labelledby="unit-label">{units.map((u) => (
          <button key={u} aria-pressed={u === unit} onClick={() => setUnit(u)}>Unit {u}</button>
        ))}</div>
      </section>
      <section className="stack">
        <p>2. Choose a game.</p>
        <ul className="g-games">{available.map(({ id, name, how, Icon }) => (
          <li key={id}><button className={`g-game ${id}`} onClick={() => { setResult(null); setRound(round + 1); setGame(id); window.scrollTo(0, 0); }}>
            <Icon aria-hidden size="2.6rem" /><b>{name}</b><span>{how}</span>
          </button></li>
        ))}</ul>
      </section>
      <details className="g-list">
        <summary>See all Unit {unit} words ({unitTerms.length})</summary>
        <dl className="g-review">{unitTerms.map((t) => <div key={t.id}><dt>{t.word}</dt><dd>{t.definition}</dd></div>)}</dl>
      </details>
    </>
  );
}
