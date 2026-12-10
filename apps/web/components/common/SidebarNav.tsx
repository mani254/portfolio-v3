"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavItem {
  label: string;
  href: string;
}

export default function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col items-center justify-center gap-6 w-full my-auto text-center">
      {items.map(({ label, href }) => {
        const isActive =
          href === "/"
            ? pathname === "/"
            : pathname === href || pathname.startsWith(href + "/");

        return (
          <Link
            key={label}
            href={href}
            className={cn(
              "hover-link font-mono text-[12px] tracking-[0.22em] uppercase transition-colors duration-200 inline-flex items-center gap-1.5",
              isActive
                ? "text-primary font-bold"
                : "text-muted-foreground font-semibold hover:text-foreground"
            )}
          >
            {isActive && <span className="text-[10px]">&gt;</span>}
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
