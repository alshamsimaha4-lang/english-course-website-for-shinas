// Saves the course data to backups/<date>.json. It holds student names and texts: keep it private.
// Passwords are not included.
//   npm run backup
import { mkdirSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Fill in site.env first (see site.env.example).");
  process.exit(1);
}
const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const keys = {
  profiles: "id", course_settings: "id", weeks: "week_no", outcomes: "code", lessons: "id", assessment_components: "id",
  events: "id", terms: "id", tutor_settings: "id", writing_rubric: "mark", submissions: "id",
};
const out = {};
for (const [table, key] of Object.entries(keys)) {
  out[table] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await db.from(table).select("*").order(key).range(from, from + 499);
    if (error) { console.error(`Backup stopped at ${table}:`, error.message); process.exit(1); }
    out[table].push(...data);
    if (data.length < 500) break;
  }
}
mkdirSync("backups", { recursive: true });
const file = `backups/${new Date().toISOString().slice(0, 16).replace(":", "-")}.json`;
writeFileSync(file, JSON.stringify(out, null, 1), { mode: 0o600 });
console.log(`Saved ${file}: ${out.profiles.length} people, ${out.submissions.length} texts.`);
