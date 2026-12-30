import Image from "next/image";
import { LogOut } from "lucide-react";
import { logout } from "@/app/actions";
import type { Profile } from "@/lib/auth";
import svcLogo from "../../public/svc-logo.jpg";
import vetLogo from "../../public/vet-logo.jpg";

export { svcLogo };

export function Header({ profile, showLogo = true }: { profile?: Profile; showLogo?: boolean }) {
  return (
    <header>
      <div className="stripe" />
      {showLogo && (
        <div className="head">
          <div className="wrap head-in">
            <Image src={svcLogo} alt="Shinas Vocational College" priority unoptimized />
            <div className="head-text">
              <strong>Level One English</strong>
              <span>{profile ? profile.full_name : "Term 2, 2026–2027"}</span>
            </div>
            {profile && (
              <form action={logout}>
                <button className="btn plain"><LogOut aria-hidden size="1.2em" /><span className="btn-text">Log out</span></button>
              </form>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <p><strong>Ms. Maha Mahfoud AlShamsi</strong><br />English Instructor</p>
        <Image src={vetLogo} alt="Vocational Education & Training" unoptimized />
      </div>
    </footer>
  );
}
