import Image from "next/image";
import Link from "next/link";
import { GraduationCap, Presentation } from "lucide-react";
import { Footer, Header, svcLogo } from "@/components/shell";

export default function Home() {
  return (
    <>
      <Header showLogo={false} />
      <main className="wrap">
        <div className="hero">
          <Image src={svcLogo} alt="Shinas Vocational College" priority unoptimized />
          <h1>Level One English Preparatory Programme</h1>
          <p className="muted">Term 2, 2026–2027</p>
        </div>
        <div className="doors">
          <Link className="door" href="/login/student"><GraduationCap aria-hidden size="3.6rem" /><b>Student</b>Log in with your ID</Link>
          <Link className="door blue" href="/login/instructor"><Presentation aria-hidden size="3.6rem" /><b>Instructor</b>Log in with your email</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
