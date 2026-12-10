"use client";

import { useThemeState } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { Moon, Sun } from "lucide-react";

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export default function ThemeToggle({ compact = false, className }: ThemeToggleProps) {
  const { theme, mounted, toggleTheme } = useThemeState();
  const isDark = mounted ? theme === "dark" : true;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "hover-link group inline-flex items-center justify-center gap-2 rounded-full border border-border/80 bg-card/80 hover:bg-accent/80 hover:border-foreground/30 text-muted-foreground hover:text-foreground transition-all duration-200 cursor-pointer select-none backdrop-blur-sm",
        compact ? "h-8 w-8 p-0" : "px-3 py-1.5 text-[11px] font-mono font-medium",
        className
      )}
    >
      <span className="relative flex h-3.5 w-3.5 items-center justify-center">
        {isDark ? (
          <Sun className="h-3.5 w-3.5 text-amber-400 transition-transform duration-300 group-hover:rotate-45" />
        ) : (
          <Moon className="h-3.5 w-3.5 text-indigo-600 transition-transform duration-300 group-hover:-rotate-12" />
        )}
      </span>
      {!compact && (
        <span className="tracking-tight">
          {isDark ? "DARK" : "LIGHT"}
        </span>
      )}
    </button>
  );
}
