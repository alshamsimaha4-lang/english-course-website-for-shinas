export type Term = { id: number; unit: number; word: string; kind: string; definition: string };

/** Words with close meanings. They never appear together as right and wrong answers. */
const close = [
  ["warning", "caution", "hazards", "emergency"],
  ["mandatory", "obligation"],
  ["precautions", "safety measures"],
  ["prevent", "protect"],
  ["equipment", "machinery"],
  ["construction", "construction site"],
  ["tradition", "customs", "culture"],
  ["distance", "duration", "frequency", "quantity"],
  ["impression", "opinion"],
  ["products", "production"],
  ["electricity", "energy"],
  ["maintaining", "repairing"],
  ["personality", "outgoing"],
  ["athletic build", "muscular build"],
  ["repairs", "fix", "diagnose"],
  ["mechanic", "automotive technician"],
  ["supervisor", "oversee"],
  ["assignment", "task"],
  ["classmate", "colleagues"],
  ["saw", "chisel", "carve wood"],
];
export const tooClose = (a: string, b: string) => close.some((g) => g.includes(a) && g.includes(b));

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Wrong answers for a word: same kind of word first, so they are believable. */
export function distractors(term: Term, terms: Term[], count: number): Term[] {
  const picked: Term[] = [];
  const pool = shuffle(terms).sort((a, b) => Number(b.kind === term.kind) - Number(a.kind === term.kind));
  for (const t of pool) {
    if (t.id === term.id || tooClose(t.word, term.word)) continue;
    picked.push(t);
    if (picked.length === count) break;
  }
  return picked;
}

/** Words that never share a round because their meanings are close. */
export function pickApart(terms: Term[], count: number): Term[] {
  const picked: Term[] = [];
  for (const t of shuffle(terms)) {
    if (picked.length === count) break;
    if (!picked.some((p) => tooClose(p.word, t.word))) picked.push(t);
  }
  return picked;
}

export const canSpell = (t: Term) => /^[a-z]{4,11}$/.test(t.word);

export function scramble(word: string): string[] {
  for (let i = 0; i < 20; i++) {
    const letters = shuffle(word.split(""));
    if (letters.join("") !== word) return letters;
  }
  return word.split("").reverse();
}
