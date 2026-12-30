export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing setting: ${name}. See site.env.example.`);
  return value;
}

/** Students sign in with an ID. The login service needs an email, so one is built from the ID. */
export const studentEmail = (id: string) => `${id.toLowerCase()}@students.invalid`;

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production" && process.env.ALLOW_HTTP_COOKIES !== "1",
  path: "/",
};
