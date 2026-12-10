import { cn } from "@/lib/utils";
import React from "react";

export interface HighlightPillProps {
  children: React.ReactNode;
  variant?: "indigo" | "sky" | "amber" | "purple" | "slate";
  className?: string;
}

export function HighlightPill({
  children,
  variant = "sky",
  className,
}: HighlightPillProps) {
  const variantStyles = {
    sky: "text-primary",
    indigo: "text-indigo-600 dark:text-indigo-300/95",
    amber: "text-amber-700 dark:text-amber-300/95",
    purple: "text-violet-600 dark:text-violet-300/95",
    slate: "text-foreground/80",
  };

  return (
    <span
      className={cn(
        "font-heading font-semibold",
        variantStyles[variant] || variantStyles.sky,
        className
      )}
    >
      {children}
    </span>
  );
}

export interface SectionHeaderProps {
  id?: string;
  headingId?: string;
  badge?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  center?: boolean;
  className?: string;
  titleClassName?: string;
  subtitleClassName?: string;
}

export default function SectionHeader({
  id,
  headingId,
  badge,
  title,
  subtitle,
  center = false,
  className,
  titleClassName,
  subtitleClassName,
}: SectionHeaderProps) {
  return (
    <header
      id={id}
      className={cn(
        "space-y-3",
        center && "text-center flex flex-col items-center mx-auto",
        className
      )}
    >
      {badge &&
        (center ? (
          <div className="inline-flex items-center gap-3 text-muted-foreground">
            <span aria-hidden="true" className="h-px w-8 bg-border/80" />
            <p className="font-mono text-[11px] font-medium tracking-[0.22em] uppercase text-primary">
              {badge}
            </p>
            <span aria-hidden="true" className="h-px w-8 bg-border/80" />
          </div>
        ) : (
          <div className="flex items-center gap-3 w-full">
            <p className="font-mono text-[11px] font-medium tracking-[0.22em] uppercase text-primary whitespace-nowrap">
              {badge}
            </p>
            <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
          </div>
        ))}

      <h2
        id={headingId}
        className={cn(
          "font-heading text-2xl sm:text-[28px] md:text-[32px] font-semibold tracking-[-0.025em] leading-[1.22] text-foreground",
          center && "text-center",
          titleClassName
        )}
      >
        {title}
      </h2>

      {subtitle && (
        <p
          className={cn(
            "text-muted-foreground text-[15px] sm:text-base leading-[1.7] max-w-2xl",
            center && "mx-auto text-center",
            subtitleClassName
          )}
        >
          {subtitle}
        </p>
      )}
    </header>
  );
}
