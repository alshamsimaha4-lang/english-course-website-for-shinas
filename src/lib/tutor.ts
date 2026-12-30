/** Shared by the pages and the server. Nothing secret here. */
export const tasks = {
  sentences: {
    title: "Sentences", unit: "Units 1–2", words: null, sentences: 5,
    instruction: "Write 5 sentences about you and a job.",
    plan: ["What is your name?", "Where are you from?", "What job do you like?", "What does this person do at work?"],
  },
  safety: {
    title: "Safety instructions", unit: "Unit 3", words: null, sentences: 5,
    instruction: "Write 5 safety instructions for a workshop.",
    plan: ["What must you wear?", "What must you not do?", "Which safety signs do you see?"],
  },
  person: {
    title: "A person I know", unit: "Unit 4", words: [75, 100], sentences: null,
    instruction: "Write a paragraph about a person you know well. Write 75–100 words.",
    plan: ["Who is this person?", "What does he or she look like?", "What is his or her personality?", "What is his or her job?", "What are his or her hobbies?"],
  },
  routine: {
    title: "My daily routine", unit: "Unit 5", words: [75, 100], sentences: null,
    instruction: "Write a paragraph about your day at home or at work. Write 75–100 words.",
    plan: ["What do you do first?", "What time do you start?", "What do you do next?", "What do you do in the evening?"],
  },
} as const satisfies Record<string, { title: string; unit: string; words: readonly [number, number] | null; sentences: number | null; instruction: string; plan: readonly string[] }>;

export type TaskId = keyof typeof tasks;
export const taskIds = Object.keys(tasks) as TaskId[];
export const isTask = (x: unknown): x is TaskId => typeof x === "string" && Object.hasOwn(tasks, x);

/** The six points the official rubric looks at, in its order. */
export const criteria = {
  clarity: "Clarity",
  organization: "Organization",
  vocabulary: "Vocabulary",
  grammar: "Grammar",
  coherence: "Joining ideas",
  errors: "Number of errors",
} as const;
export type Criterion = keyof typeof criteria;
export const criterionIds = Object.keys(criteria) as Criterion[];

export type Feedback = {
  in_english: boolean;
  sentences: number;
  strengths: string[];
  criteria: Record<Criterion, string>;
  priorities: { criterion: Criterion; quote: string; hint: string; example: string }[];
  follow_up: string;
};
export type Submission = { id: number; task: TaskId; body: string; feedback: Feedback; created_at: string };
export type RubricBand = { mark: number; name: string; description: string };

export const MIN_WORDS = 5;
export const MAX_CHARS = 2000;
export const countWords = (text: string) => text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)?.length ?? 0;
