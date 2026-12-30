/** The same two jobs as src/app/student/tutor/actions.ts, done inside the browser. */
import { checkText } from "@/lib/checker";
import { xmlText } from "@/lib/docx-text";
import { countWords, isTask, MAX_CHARS, MIN_WORDS, type Submission } from "@/lib/tutor";
import { addText, getCourse } from "./store";

const MAX_XML = 5_000_000;

async function unpack(data: Uint8Array<ArrayBuffer>) {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const decode = new TextDecoder();
  let text = "";
  for (let size = 0; ;) {
    const { done, value } = await reader.read();
    if (done) return text + decode.decode();
    size += value.length;
    if (size > MAX_XML) { await reader.cancel(); throw new Error("too big"); }
    text += decode.decode(value, { stream: true });
  }
}

async function docxText(buffer: ArrayBuffer): Promise<string | null> {
  try {
    const v = new DataView(buffer);
    let end = buffer.byteLength - 22;
    while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) return null;
    let at = v.getUint32(end + 16, true);
    for (let n = v.getUint16(end + 10, true); n > 0; n--) {
      if (v.getUint32(at, true) !== 0x02014b50) return null;
      const nameLength = v.getUint16(at + 28, true);
      if (new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength)) === "word/document.xml") {
        const method = v.getUint16(at + 10, true);
        const local = v.getUint32(at + 42, true);
        const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
        const data = new Uint8Array(buffer, start, v.getUint32(at + 20, true));
        if (method !== 0 && method !== 8) return null;
        return xmlText(method === 8 ? await unpack(data) : new TextDecoder().decode(data));
      }
      at += 46 + nameLength + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
  } catch {
    // Damaged file, too large when unpacked, or an old browser.
  }
  return null;
}

export async function readWord(form: FormData): Promise<{ text?: string; error?: string }> {
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choose a Word file." };
  if (!/\.docx$/i.test(file.name)) return { error: "This is not a Word file. Choose a file that ends in .docx." };
  const text = await docxText(await file.arrayBuffer());
  if (text === null) return { error: "I cannot open this file. Copy your text and paste it here." };
  if (!text) return { error: "There is no text in this file." };
  if (text.length > MAX_CHARS) return { error: "This text is too long. Copy only your answer and paste it here." };
  return { text };
}

export async function checkWriting(form: FormData): Promise<{ result?: Submission; error?: string }> {
  const task = form.get("task");
  const body = String(form.get("text") ?? "").replaceAll("\r\n", "\n").trim();
  if (!isTask(task)) return { error: "Choose a writing task." };
  if (countWords(body) < MIN_WORDS) return { error: "Your text is too short. Write more." };
  const result = { id: Date.now(), task, body, feedback: checkText(task, body, getCourse().terms.map((t) => t.word)), created_at: new Date().toISOString() };
  addText(result);
  return { result };
}
