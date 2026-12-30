import { countWords, tasks, type Criterion, type Feedback, type TaskId } from "./tutor";

/**
 * A free writing checker. It looks for common A1–A2 mistakes with fixed rules, so it costs nothing
 * and sends nothing to another company. It cannot understand meaning, so it never gives a mark.
 * Each rule must be careful: a missed mistake is better than calling correct English wrong.
 */
type Rule = { id: string; criterion: Criterion; hint: string; example: string; next: string; find: (t: Text) => string[] };
type Text = { all: string; sentences: string[] };

const words = (s: string) => s.trim().split(/\s+/).join("|");
const verbs = words(`have work like play go live eat drink start finish study speak want need help drive read write watch
  wear come get make take wake sleep visit cook clean fix repair teach love enjoy walk run use buy sell know think look
  feel listen pray talk leave arrive return open close check carry sit stand give meet swim travel spend stay relax`);
const sVerbs = words(`has works likes plays goes lives eats drinks starts finishes studies speaks wants needs helps drives
  reads writes watches wears comes gets makes takes wakes sleeps visits cooks cleans fixes repairs teaches loves enjoys
  walks runs uses buys sells knows thinks feels listens prays talks leaves arrives carries gives meets swims travels`);
const asks = words("do does did can could will would must should may might shall let make makes help helps don't doesn't didn't can't won't mustn't");
const family = words("father mother brother sister friend teacher boss manager uncle aunt cousin son daughter wife husband grandfather grandmother");

/** Finds a pattern and gives back the words found, unless the word before makes it correct English. */
const search = (t: Text, pattern: RegExp, notAfter?: string) => {
  const stop = notAfter && new RegExp(`(?:^|[^\\p{L}'])(?:${notAfter})\\s+$`, "iu");
  return t.sentences.flatMap((s) => [...s.matchAll(pattern)]
    .filter((m) => !stop || !stop.test(s.slice(0, m.index)))
    .map((m) => m[0].trim()));
};
const firstWords = (s: string, n = 5) => s.split(/\s+/).slice(0, n).join(" ");
const lastWords = (s: string, n = 5) => s.split(/\s+/).slice(-n).join(" ");

const rules: Rule[] = [
  {
    id: "third-person", criterion: "grammar",
    hint: "Look at the verb. Is this the correct form for one person (he, she)?",
    example: "My sister lives in Sohar. She has two children.",
    next: "Write 3 sentences about the job of one person. Start with He or She.",
    find: (t) => [
      ...search(t, new RegExp(`\\b(?:he|she)\\s+(?:always\\s+|usually\\s+|often\\s+|sometimes\\s+|never\\s+|also\\s+)?(?:${verbs}|don't)\\b(?!')`, "gi"), `${asks}|(?:he|she) (?:and|or)`),
      ...search(t, new RegExp(`\\b(?:my|his|her)\\s+(?:${family})\\s+(?:${verbs}|don't)\\b(?!')`, "gi"), `${asks}|and|or`),
    ],
  },
  {
    id: "plural-verb", criterion: "grammar",
    hint: "Look at the verb after I, we or they. Does it need s?",
    example: "They live in Muscat. I work in a shop.",
    next: "Write 3 sentences about you and your family. Start with I, We and They.",
    find: (t) => search(t, new RegExp(`\\b(?:I|we|they)\\s+(?:always\\s+|usually\\s+|often\\s+|sometimes\\s+|never\\s+|also\\s+)?(?:${sVerbs}|doesn't)\\b`, "gi")),
  },
  {
    id: "be", criterion: "grammar",
    hint: "Look at am, is and are. Which one goes with this person?",
    example: "I am a student. She is a nurse. They are at work.",
    next: "Write 3 sentences: one with am, one with is, one with are.",
    find: (t) => [
      ...search(t, /\b(?:I (?:is|are)|(?:he|she) (?:are|am)|(?:we|they) (?:is|am))\b/gi, "and|or|than"),
      ...search(t, /\b(?:he|she|I|we|they) (?:tall|short|kind|funny|friendly|from|years|old|married|single|happy|tired|a|an)\b/gi, `${asks}|am|is|are|was|were|and|as|than`),
    ],
  },
  {
    id: "be-plus-verb", criterion: "grammar",
    hint: "There are two verbs together here. Do you need both?",
    example: "I go to college every day.",
    next: "Write 3 things you do every day. Use one verb in each sentence.",
    find: (t) => search(t, /\b(?:I am|I'm|(?:he|she) is|(?:he|she)'s|(?:we|they) are|(?:we|they)'re) (?:go|live|eat|play|have|wear|start|get|come|wake|study|drive|speak|want|need)\b/gi),
  },
  {
    id: "age", criterion: "grammar",
    hint: "For age, we do not use have or has. Which verb do we use?",
    example: "My brother is 12 years old.",
    next: "Write the ages of 3 people in your family.",
    find: (t) => search(t, /\b(?:have|has) (?:\d+|\p{L}+(?:[ -]\p{L}+)?) years? old\b/giu),
  },
  {
    id: "modal", criterion: "grammar",
    hint: "Look at the word after must or can. Do you need to, s or ing?",
    example: "You must stop. You can sit here.",
    next: "Write 3 safety rules. Start with You must.",
    find: (t) => search(t, new RegExp(`\\b(?:must|can|should|mustn't|can't)(?: not)? (?:to \\p{L}+|(?:${sVerbs}))\\b`, "giu")),
  },
  {
    id: "like-ing", criterion: "grammar",
    hint: "Look at the second verb after like, love or enjoy. How does it end?",
    example: "I like cooking. She enjoys painting.",
    next: "Write 3 sentences about your hobbies. Use like and a verb with ing.",
    find: (t) => search(t, /\b(?:likes?|loves?|enjoys?) (?:play|watch|read|swim|go|eat|drive|write|listen|visit|make|travel|speak)\b/gi),
  },
  {
    id: "a-an", criterion: "grammar",
    hint: "Look at a or an. What is the first sound of the next word?",
    example: "a car, an egg, an old car",
    next: "Write a or an before these words: engineer, driver, office, apron.",
    find: (t) => [
      ...search(t, /\ba (?:[aei]\p{L}+|o(?!n(?:e|ce)\b)\p{L}+|un(?:cle|safe|happy|tidy|healthy|friendly|der)\p{L}*|ugly|umbrella)\b/gu).filter((x) => !/^a eu/.test(x)),
      ...search(t, /\ban (?:[bcdfgjklmnpqrstvwyz]\p{Ll}+|h(?!our|onest|ono|eir)\p{Ll}+)\b/gu),
    ],
  },
  {
    id: "hair", criterion: "grammar",
    hint: "We do not use a with hair. Read this part again.",
    example: "She has long brown hair.",
    next: "Describe the hair of 3 people you know.",
    find: (t) => search(t, /\ba (?:(?:long|short|black|brown|white|grey|gray|dark|curly|straight|beautiful|nice)\s+){1,3}hair\b(?! (?:net|cut|dryer|band|style|cover))/gi),
  },
  {
    id: "capital-start", criterion: "errors",
    hint: "This is the start of a sentence. Look at the first letter.",
    example: "The bus is late. We are waiting.",
    next: "Copy 3 of your sentences. Check the first letter and the full stop.",
    find: (t) => t.sentences.filter((s) => /^["'“‘(]?\p{Ll}/u.test(s)).map((s) => firstWords(s)),
  },
  {
    id: "full-stop", criterion: "errors",
    hint: "This is the end of a sentence. What do you need here?",
    example: "I work in a bank.",
    next: "Copy 3 of your sentences. Check the first letter and the full stop.",
    find: (t) => t.sentences.filter((s) => !/[.!?…]["'”’)]*$/.test(s)).map((s) => lastWords(s)),
  },
  {
    id: "capital-i", criterion: "errors",
    hint: "When we write about me, how do we write this word?",
    example: "My friend and I like tea.",
    next: "Write 3 sentences about you. Use I in each sentence.",
    find: (t) => search(t, /(?<![\p{L}.'’])i(?:['’](?:m|ve|ll|d))?(?![\p{L}.'’])(?: \p{L}+)?/gu),
  },
  {
    id: "capital-name", criterion: "errors",
    hint: "This is a name of a day, month, place or language. Look at the first letter.",
    example: "On Sunday I study French.",
    next: "Write 3 days, 2 months and 2 places. Use capital letters.",
    find: (t) => search(t, /(?<!\p{L})(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday|january|february|april|june|july|august|september|october|november|december|oman|omani|muscat|sohar|shinas|salalah|nizwa|sur|english|arabic|ramadan)(?!\p{L})/gu),
  },
  {
    id: "space", criterion: "errors",
    hint: "Look after the full stop or comma. What is missing between the words?",
    example: "He is tall. He is kind.",
    next: "Copy 2 of your sentences. Leave a space after each full stop and comma.",
    find: (t) => [...t.all.matchAll(/\p{L}+(?:[.!?](?=\p{Lu}\p{Ll})|,(?=\p{L}))\p{L}+/gu)].map((m) => m[0]),
  },
  {
    id: "spelling", criterion: "errors",
    hint: "Check the spelling of this word in a dictionary.",
    example: "",
    next: "Write each corrected word 3 times. Then use it in a sentence.",
    find: (t) => search(t, new RegExp(`\\b(?:${words(`becouse becuase becose beacuse freind frend firend frind beatiful beutiful beautifull wich recieve
      studing writting eatting tomorow tommorow saftey safty glases gloveses helmit helmat brakfast breakfst bisness colage collge
      famely famliy brothr intresting intersting wensday wendsday thier alot evry evrey enginer engneer mecanic maintanance equipement
      langauge languege usualy usally somtimes allways morining moring evning`)})\\b`, "gi")),
  },
  {
    id: "double-word", criterion: "errors",
    hint: "Read these words again. Do you need both?",
    example: "", next: "Read your text aloud slowly. Touch each word with your finger.",
    find: (t) => search(t, /\b(the|a|an|is|are|am|and|in|on|at|to|of|he|she|I|my|his|her|with|for|we|they)\s+\1\b/gi),
  },
  {
    id: "long-sentence", criterion: "organization",
    hint: "This sentence is very long. Make two or three short sentences.",
    example: "I get up at five. Then I have breakfast.",
    next: "Choose your longest sentence. Write it again as two sentences.",
    find: (t) => t.sentences.filter((s) => countWords(s) > 25).map((s) => firstWords(s)),
  },
];

const links = ["and", "but", "because", "so", "then", "first", "next", "after", "before", "also", "when", "finally"];

function splitSentences(text: string) {
  return text.split(/\n+/)
    .map((line) => line.replace(/^\s*(?:\d+\s*[.)-]|[-•*–])\s*/, "").trim())
    .filter((line) => /\p{L}/u.test(line))
    .flatMap((line) => line
      .split(/(?<=[.!?]["'”’)]*)(?<!\b(?:Mr|Mrs|Ms|Dr|a\.m|p\.m|e\.g|i\.e|etc|St)\.)(?:\s+|(?=\p{Lu}\p{Ll}))/iu)
      .filter((s) => /\p{L}/u.test(s)));
}

const list = (items: string[]) => items.slice(0, 5).join(", ");
const times = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function checkText(task: TaskId, raw: string, courseWords: string[] = []): Feedback {
  // Phones and Word type a curly apostrophe. The rules use the straight one, which has the same length.
  const all = raw.replaceAll("’", "'");
  const sentences = splitSentences(all);
  const text = { all, sentences };
  const letters = all.match(/\p{L}/gu)?.length ?? 0;
  const inEnglish = letters > 0 && (all.match(/[a-z]/gi)?.length ?? 0) / letters > 0.6;
  const total = countWords(all);
  const { words: range, sentences: wanted } = tasks[task];

  const found = rules
    .map((rule, order) => ({ rule, order, hits: inEnglish ? rule.find(text) : [] }))
    .filter((f) => f.hits.length > 0)
    .sort((a, b) => b.hits.length - a.hits.length || a.order - b.order);
  const has = (id: string) => found.some((f) => f.rule.id === id);
  const count = (c: Criterion) => found.filter((f) => f.rule.criterion === c).reduce((n, f) => n + f.hits.length, 0);
  const lower = all.toLowerCase();
  const usedLinks = links.filter((w) => new RegExp(`\\b${w}\\b`).test(lower));
  const usedWords = [...new Set(courseWords.map((w) => w.toLowerCase()))]
    .filter((w) => new RegExp(`(?<!\\p{L})${w.replace(/[^\p{L}\p{N} '-]/gu, ".")}(?!\\p{L})`, "u").test(lower));
  const starts = sentences.map((s) => s.split(/\s+/)[0].toLowerCase());
  const sameStart = starts.some((w, i) => i > 2 && starts.slice(i - 3, i).every((x) => x === w));

  const strengths = !inEnglish ? [] : [
    range && total >= range[0] && total <= range[1] && "Your text is the right length.",
    wanted && sentences.length >= wanted && `You wrote ${times(sentences.length, "sentence")}.`,
    sentences.length > 1 && !has("capital-start") && "You start every sentence with a capital letter.",
    sentences.length > 1 && !has("full-stop") && "You end every sentence correctly.",
    usedWords.length > 1 && `You use words from the course: ${list(usedWords)}.`,
    usedLinks.length > 1 && `You join your ideas with: ${list(usedLinks)}.`,
    !sameStart && sentences.length > 4 && "Your sentences start in different ways.",
    `You wrote ${times(total, "word")} in English.`,
    "You started the task. Now make your text better.",
  ].filter((s): s is string => Boolean(s)).slice(0, 2);

  const grammar = count("grammar");
  const errors = count("errors");
  const top = found[0]?.rule;
  return {
    in_english: inEnglish,
    sentences: sentences.length,
    strengths,
    criteria: {
      clarity: "Read your text to a partner. Can your partner understand every sentence?",
      organization: has("long-sentence") ? "Some sentences are too long. Make them shorter."
        : range ? "Is your first sentence about the topic? Are the ideas in a good order?" : "Is there one idea in each sentence?",
      vocabulary: usedWords.length > 0 ? `Course words in your text: ${list(usedWords)}. Can you add one more?` : "Use some words from the vocabulary games.",
      grammar: grammar > 0 ? `Check ${times(grammar, "place")}. Look at the verbs first.` : "I found no common grammar mistakes. Check your verbs again.",
      coherence: sameStart ? "Many sentences start with the same word. Change one or two."
        : usedLinks.length > 1 ? `You use: ${list(usedLinks)}. Good.` : "Join some ideas with and, but or because.",
      errors: errors > 0 ? `Check ${times(errors, "place")}: capital letters, full stops or spelling.` : "I found no mistakes with capital letters and full stops.",
    },
    priorities: found.slice(0, 3).map(({ rule, hits }) => ({
      criterion: rule.criterion,
      quote: hits[0],
      hint: hits.length > 1 ? `${rule.hint} Find ${times(hits.length, "place")} like this.` : rule.hint,
      example: rule.example,
    })),
    follow_up: !inEnglish ? "Write your text again in English." : top?.next ?? (range ? "Add one sentence with because. Then read your text aloud." : "Join two of your sentences with and or but."),
  };
}
