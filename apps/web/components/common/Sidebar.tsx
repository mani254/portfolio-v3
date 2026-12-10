import { Github, Linkedin, Mail } from "lucide-react";
import Link from "next/link";
import PhysicsLogo from "./PhysicsLogo";
import SidebarNav from "./SidebarNav";
import ThemeToggle from "./ThemeToggle";

const NAV = [
  { label: "WORK", href: "/projects" },
  { label: "ABOUT ME", href: "/" },
  { label: "BLOGS", href: "/blogs" },
  { label: "CONTACT", href: "/contact" },
];

const SOCIALS = [
  {
    href: "https://github.com/mani254",
    icon: Github,
    label: "GitHub",
  },
  {
    href: "https://www.linkedin.com/in/sai0421/",
    icon: Linkedin,
    label: "LinkedIn",
  },
  {
    href: "mailto:msmanikanta25@gmail.com",
    icon: Mail,
    label: "Email",
  },
];

export default function Sidebar() {
  return (
    <aside className="hidden md:flex fixed top-0 left-0 h-screen w-[240px] flex-col items-center justify-between py-9 z-40 select-none bg-transparent border-r border-border/40">
      {/* ── Top Physics Vector Logo ── */}
      <div className="flex flex-col items-center w-full px-4 gap-3">
        <Link
          href="/"
          className="w-full flex flex-col items-center cursor-pointer"
          aria-label="Manikanta - Home"
        >
          <PhysicsLogo />
        </Link>

        <ThemeToggle />
      </div>

      {/* ── Middle Nav ── */}
      <SidebarNav items={NAV} />

      {/* ── Bottom Section: Heading + Email + Socials ── */}
      <div className="flex flex-col items-center gap-2.5 w-full px-4 text-center pb-2">
        <span className="font-mono text-[10px] font-bold tracking-[0.22em] uppercase text-muted-foreground/80">
          Drop me a message
        </span>

        <a
          href="mailto:msmanikanta25@gmail.com"
          className="hover-link font-mono text-[11.5px] font-medium text-muted-foreground hover:text-primary hover:underline underline-offset-4 transition-colors tracking-tight"
        >
          msmanikanta25@gmail.com
        </a>

        <div className="flex items-center justify-center gap-6 mt-1.5 w-full">
          {SOCIALS.map(({ href, icon: Icon, label }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className="hover-link text-muted-foreground hover:text-primary transition-all duration-200 hover:scale-115"
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={1.8} />
            </a>
          ))}
        </div>
      </div>
    </aside>
  );
}
