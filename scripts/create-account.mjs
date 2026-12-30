// Creates one account, or resets a password, and prints a random first password once.
//   npm run account -- instructor <college email> "<full name>"
//   npm run account -- student <student ID> "<full name>" ["<group>"]
//   npm run account -- reset <student ID or college email>
import { randomInt } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [role, id, name, group] = process.argv.slice(2);
if (!["instructor", "student", "reset"].includes(role) || !id || (role !== "reset" && !name)) {
  console.error('Use: npm run account -- student <student ID> "<full name>" ["<group>"]');
  console.error("     npm run account -- reset <student ID or college email>");
  process.exit(1);
}
const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Fill in site.env first (see site.env.example).");
  process.exit(1);
}
const login = id.trim().toLowerCase();
const isId = role === "student" || (role === "reset" && !login.includes("@"));
if (isId ? !/^[a-z0-9-]{3,20}$/.test(login) : !/^[^\s@]+@[^\s@]+$/.test(login)) {
  console.error(isId ? "The student ID may use letters, numbers and - only." : "Use a full email address.");
  process.exit(1);
}
// No 0/o, 1/l/i: easy to read from paper.
const letters = "abcdefghjkmnpqrstuvwxyz23456789";
const password = Array.from({ length: 12 }, () => letters[randomInt(letters.length)]).join("");
const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
if (role === "reset") {
  const { data: found, error: findError } = await db.from("profiles").select("id")
    .eq("login_id", login.split("@")[0]).eq("role", isId ? "student" : "instructor");
  if (findError || found.length !== 1) { console.error("Not reset:", findError?.message ?? "no account with this ID or email."); process.exit(1); }
  // The person must choose a new password at the next login. This is set first, so a failure is safe.
  const { error: flagError } = await db.from("profiles").update({ must_change_password: true }).eq("id", found[0].id);
  const { error: resetError } = flagError ? { error: flagError } : await db.auth.admin.updateUserById(found[0].id, { password });
  if (resetError) { console.error("Not reset:", resetError.message); process.exit(1); }
  // Also removes the 15-minute lock that follows too many wrong passwords.
  const { error: lockError } = await db.from("login_attempts").delete().eq("login_key", isId ? `${login}@students.invalid` : login);
  if (lockError) console.error("The password is reset, but the account may stay locked for 15 minutes.");
  console.log(`Password reset for ${login}\nFirst password (shown once): ${password}`);
  process.exit(0);
}
const { data, error } = await db.auth.admin.createUser({
  email: role === "student" ? `${login}@students.invalid` : login,
  password,
  email_confirm: true,
});
if (error) { console.error("Not created:", error.message); process.exit(1); }
const { error: profileError } = await db.from("profiles").insert({
  id: data.user.id, role, login_id: login.split("@")[0], full_name: name, group_name: group ?? null,
});
if (profileError) {
  await db.auth.admin.deleteUser(data.user.id);
  console.error("Not created:", profileError.message);
  process.exit(1);
}
console.log(`Created ${role} ${login}\nFirst password (shown once): ${password}`);
