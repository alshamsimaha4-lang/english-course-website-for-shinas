"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChartPie, PencilLine, Puzzle } from "lucide-react";
import type { Role } from "@/lib/auth";

const links = {
  student: [
    { href: "/student", label: "Weekly plan", Icon: CalendarDays },
    { href: "/student/assessment", label: "Assessment", Icon: ChartPie },
    { href: "/student/games", label: "Games", Icon: Puzzle },
    { href: "/student/tutor", label: "Writing tutor", Icon: PencilLine },
  ],
  instructor: [
    { href: "/instructor", label: "Dates", Icon: CalendarDays },
    { href: "/instructor/tutor", label: "Writing tutor", Icon: PencilLine },
  ],
};

export function Nav({ role }: { role: Role }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main pages">
      <ul className="wrap">
        {links[role].map(({ href, label, Icon }) => {
          const here = path === href || (href === "/student" && path.startsWith("/student/week"));
          return (
            <li key={href}>
              <Link href={href} aria-current={here ? "page" : undefined}><Icon aria-hidden size="1.3em" />{label}</Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
