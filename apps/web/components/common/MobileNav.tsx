"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { useState } from "react";
import { Hamburger } from "./Hamburger";
import { MobileMenuContent } from "./MobileMenuContent";
import PhysicsLogo from "./PhysicsLogo";
import ThemeToggle from "./ThemeToggle";

export default function MobileNav() {
  const [menuActive, setMenuActive] = useState(false);

  return (
    <>
      <header
        className={cn(
          "flex md:hidden fixed top-0 left-0 right-0 z-[80] px-4 py-3 items-center justify-between transition-all duration-300",
          menuActive
            ? "bg-transparent"
            : "bg-background/85 backdrop-blur-md border-b border-border/60"
        )}
      >
        {/* Physics Vector Logo + Name */}
        <Link
          href="/"
          onClick={() => setMenuActive(false)}
          className="select-none"
          aria-label="Manikanta - Home"
        >
          <PhysicsLogo compact />
        </Link>

        {/* Theme Toggle + Hamburger */}
        <div className="flex items-center gap-2.5">
          <ThemeToggle compact />
          <Hamburger
            isActive={menuActive}
            toggle={() => setMenuActive((v) => !v)}
          />
        </div>
      </header>

      <MobileMenuContent
        menuActive={menuActive}
        onClose={() => setMenuActive(false)}
      />
    </>
  );
}
