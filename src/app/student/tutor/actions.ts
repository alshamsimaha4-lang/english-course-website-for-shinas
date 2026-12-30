"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { checkText } from "@/lib/checker";
import { getTerms } from "@/lib/course";
import { docxText } from "@/lib/docx";
import { adminClient } from "@/lib/supabase";
import { countWords, isTask, MAX_CHARS, MIN_WORDS, type Submission } from "@/lib/tutor";

const MAX_FILE = 2_000_000;

/** Reads a Word file and gives the text back, so the student can see it before the check. */
export async function readWord(form: FormData): Promise<{ text?: string; error?: string }> {
  await requireRole("student");
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choose a Word file." };
  if (!/\.docx$/i.test(file.name)) return { error: "This is not a Word file. Choose a file that ends in .docx." };
  if (file.size > MAX_FILE) return { error: "This file is too big. The limit is 2 MB." };
  const text = docxText(Buffer.from(await file.arrayBuffer()));
  if (text === null) return { error: "I cannot open this file. Copy your text and paste it here." };
  if (!text) return { error: "There is no text in this file." };
  if (text.length > MAX_CHARS) return { error: "This text is too long. Copy only your answer and paste it here." };
  return { text };
}

export async function checkWriting(form: FormData): Promise<{ result?: Submission; error?: string }> {
  const { id: student } = await requireRole("student");
  const task = form.get("task");
  const body = String(form.get("text") ?? "").replaceAll("\r\n", "\n").replaceAll("\0", "").trim();
  if (!isTask(task)) return { error: "Choose a writing task." };
  if (countWords(body) < MIN_WORDS) return { error: "Your text is too short. Write more." };
  if (body.length > MAX_CHARS) return { error: "Your text is too long. Make it shorter." };

  const terms = await getTerms();
  const feedback = checkText(task, body, terms.map((t) => t.word));
  const { data, error } = await adminClient().rpc("save_writing", { p_student: student, p_task: task, p_body: body, p_feedback: feedback });
  if (error) {
    console.error("Writing tutor:", error.message);
    return { error: "Something went wrong. Please try again." };
  }
  const saved = data[0];
  if (!saved) return { error: "You cannot check more texts today. Come back tomorrow." };
  revalidatePath("/student/tutor");
  return { result: { id: saved.id, task, body, feedback, created_at: saved.created_at } };
}
