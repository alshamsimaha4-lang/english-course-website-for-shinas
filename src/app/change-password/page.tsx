import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { changePassword } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Footer, Header } from "@/components/shell";
import { getProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "New password" };

export default async function ChangePasswordPage() {
  const profile = await getProfile();
  if (!profile) redirect("/");
  return (
    <>
      <Header profile={profile} />
      <main className="wrap">
        <div className="narrow">
          <h1>Make a new password</h1>
          <p>Use 8 or more letters and numbers. Do not tell other people.</p>
          <div className="panel">
            <ActionForm action={changePassword} button="Save password">
              <div className="field">
                <label htmlFor="password">New password</label>
                <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
              </div>
              <div className="field">
                <label htmlFor="confirm">Write it again</label>
                <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
              </div>
            </ActionForm>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
