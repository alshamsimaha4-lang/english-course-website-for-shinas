import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GraduationCap, Presentation } from "lucide-react";
import { login } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Footer, Header } from "@/components/shell";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (role !== "student" && role !== "instructor") notFound();
  const student = role === "student";
  const Icon = student ? GraduationCap : Presentation;
  return (
    <>
      <Header />
      <main className="wrap">
        <div className="narrow">
          <h1 style={{ display: "flex", gap: ".7rem", alignItems: "center" }}>
            <Icon aria-hidden size="1.3em" color={student ? "var(--green-ink)" : "var(--blue-ink)"} />
            {student ? "Student login" : "Instructor login"}
          </h1>
          <div className="panel">
            <ActionForm action={login.bind(null, role)} button="Log in" buttonClass={student ? "btn" : "btn blue"}>
              <div className="field">
                <label htmlFor="id">{student ? "Student ID" : "College email"}</label>
                <input id="id" name="id" type={student ? "text" : "email"} autoComplete="username" autoCapitalize="none" spellCheck={false} required />
              </div>
              <div className="field">
                <label htmlFor="password">Password</label>
                <input id="password" name="password" type="password" autoComplete="current-password" required />
                {student && <small>Your teacher gives you your first password.</small>}
              </div>
            </ActionForm>
          </div>
          <p>{student && "Forgot your password? Ask your teacher. "}<Link href="/">Back to the first page</Link></p>
        </div>
      </main>
      <Footer />
    </>
  );
}
