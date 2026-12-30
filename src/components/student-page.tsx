import { requireRole } from "@/lib/auth";
import { Footer, Header } from "./shell";
import { Nav } from "./nav";

/** Every student page uses this, so the login check runs on every request. */
export async function StudentPage({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("student");
  return (
    <>
      <Header profile={profile} />
      <Nav role="student" />
      <main className="wrap">{children}</main>
      <Footer />
    </>
  );
}
