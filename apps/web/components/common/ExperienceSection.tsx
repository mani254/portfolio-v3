"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import React, { useState } from "react";
import type { LexicalRichText, PortfolioExperience } from "@/lib/cms";
import { CompanyLogo } from "./CompanyLogo";
import SectionHeader, { HighlightPill } from "./SectionHeader";
import { TechIcon } from "./TechIcon";

const EXPERIENCE_TECH_MAP: Record<string, string[]> = {
  worldvisa: [
    "Next.js",
    "TypeScript",
    "React",
    "Node.js",
    "Convex",
    "Socket.IO",
    "Sanity",
    "OpenAI",
    "Perplexity",
    "Tailwind CSS",
  ],
  "mern stack consultant": [
    "TypeScript",
    "React",
    "Node.js",
    "Express",
    "MongoDB",
    "AWS",
    "Redis",
    "Docker",
    "Tailwind CSS",
  ],
  webomindapps: [
    "JavaScript",
    "React",
    "Next.js",
    "Tailwind CSS",
    "HTML5",
    "CSS3",
    "Git",
    "REST APIs",
  ],
};

function formatMonthYear(dateStr?: string): string {
  if (!dateStr) return "Present";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${month}.${year}`;
}

function calculateDuration(startDateStr: string, endDateStr?: string): string {
  const start = new Date(startDateStr);
  const end = endDateStr ? new Date(endDateStr) : new Date();

  if (isNaN(start.getTime())) return "";

  let months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth()) +
    1;
  if (months <= 0) months = 1;

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} yr${years > 1 ? "s" : ""}`);
  if (remainingMonths > 0)
    parts.push(`${remainingMonths} mo${remainingMonths > 1 ? "s" : ""}`);

  return parts.join(" ") || "1 mo";
}

interface LexicalNodeLike {
  type?: string;
  text?: string;
  children?: LexicalNodeLike[];
}

function extractLexicalText(node?: LexicalNodeLike): string {
  if (!node) return "";
  if (typeof node.text === "string") return node.text;
  if (!Array.isArray(node.children)) return "";
  return node.children.map(extractLexicalText).join("");
}

function parseExperienceDescription(description?: LexicalRichText) {
  const children = description?.root?.children as LexicalNodeLike[] | undefined;
  if (!children || !Array.isArray(children)) {
    return { summary: null, bullets: [] as string[] };
  }

  let summary: string | null = null;
  const bullets: string[] = [];

  for (const node of children) {
    if (node.type === "list" && Array.isArray(node.children)) {
      for (const item of node.children) {
        const text = extractLexicalText(item).trim();
        if (text && text.toLowerCase() !== "key contributions:" && text.toLowerCase() !== "key contributions") {
          bullets.push(text);
        }
      }
      continue;
    }

    const text = extractLexicalText(node).trim();
    if (!text) continue;

    const lower = text.toLowerCase();
    if (lower === "key contributions:" || lower === "key contributions") {
      continue;
    }

    if (!summary) {
      summary = text;
    } else {
      bullets.push(text);
    }
  }

  return { summary, bullets };
}

interface ExperienceSectionProps {
  experiences?: PortfolioExperience[];
}

export default function ExperienceSection({
  experiences = [],
}: ExperienceSectionProps) {
  const [openId, setOpenId] = useState<string | null>(() =>
    experiences.length > 0
      ? experiences[0].id || experiences[0].companyName
      : null
  );

  const toggleExpand = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  if (!experiences || experiences.length === 0) return null;

  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="unique-section"
    >
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8 lg:gap-14 items-start">
          {/* Left Contextual Column */}
          <div className="lg:sticky lg:top-24 space-y-4">
            <SectionHeader
              badge="EXPERIENCE"
              headingId="experience-heading"
              title={
                <>
                  Where I&apos;ve{" "}
                  <HighlightPill variant="sky">worked</HighlightPill> &amp;
                  what I&apos;ve{" "}
                  <HighlightPill variant="indigo">shipped.</HighlightPill>
                </>
              }
            />

            <div className="hidden lg:flex flex-col gap-2.5 pt-1 text-xs text-muted-foreground">
              <div className="flex items-center gap-2 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span>3+ Years Engineering Work</span>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-border" />
                <span>Full-Stack &amp; Systems Architecture</span>
              </div>
              <p className="text-[14px] text-muted-foreground leading-[1.7] pt-1">
                A breakdown of engineering teams, ownership areas, and production
                systems I&apos;ve built and scaled.
              </p>
            </div>
          </div>

          {/* Right Main Column: Timeline Accordion */}
          <div className="min-w-0">
            <div className="relative border-l border-border/80 ml-1.5 sm:ml-4 pl-4 sm:pl-7 space-y-7 sm:space-y-9">
              {experiences.map((exp, index) => {
                const expKey = exp.id || exp.companyName || String(index);
                const isOpen = openId === expKey;
                const contentId = `exp-content-${index}`;

                const startDate = formatMonthYear(exp.startDate);
                const endDate = exp.endDate
                  ? formatMonthYear(exp.endDate)
                  : "Present";
                const duration = calculateDuration(exp.startDate, exp.endDate);

                const { summary, bullets } = parseExperienceDescription(
                  exp.description
                );

                const lookupKey = exp.companyName.toLowerCase();
                const techs =
                  EXPERIENCE_TECH_MAP[lookupKey] ||
                  EXPERIENCE_TECH_MAP[
                    Object.keys(EXPERIENCE_TECH_MAP).find((k) =>
                      lookupKey.includes(k)
                    ) || ""
                  ] || [
                    "TypeScript",
                    "React",
                    "Next.js",
                    "Node.js",
                    "Tailwind CSS",
                  ];

                return (
                  <article
                    key={expKey}
                    className="relative group transition-all duration-200"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute -left-4 sm:-left-7 top-4 w-4 sm:w-7 h-[1px] bg-border/80"
                    />

                    <button
                      type="button"
                      onClick={() => toggleExpand(expKey)}
                      aria-expanded={isOpen}
                      aria-controls={contentId}
                      className="w-full text-left flex items-start justify-between gap-3 sm:gap-4 py-1 group/btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg transition-colors cursor-pointer select-none"
                    >
                      <div className="flex items-start gap-2.5 sm:gap-3.5 min-w-0">
                        <CompanyLogo
                          src={exp.logo}
                          name={exp.companyName}
                          className="mt-0.5"
                        />

                        <div className="min-w-0">
                          <h3 className="font-heading font-semibold text-base sm:text-[17px] text-foreground tracking-tight leading-snug">
                            {exp.designation}{" "}
                            <span className="text-muted-foreground font-normal text-xs sm:text-sm md:text-base">
                              — {exp.companyName}
                            </span>
                          </h3>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-muted-foreground font-mono">
                            <span>{exp.employmentType || "Full-time"}</span>
                            <span aria-hidden="true" className="text-border">
                              |
                            </span>
                            <span>
                              {startDate}—{endDate}
                            </span>
                            {duration && (
                              <>
                                <span aria-hidden="true" className="text-border">
                                  |
                                </span>
                                <span>{duration}</span>
                              </>
                            )}
                            {exp.location && (
                              <>
                                <span aria-hidden="true" className="text-border">
                                  ·
                                </span>
                                <span>{exp.location}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center text-muted-foreground group-hover/btn:text-foreground transition-colors">
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 sm:h-5 sm:w-5 transition-transform duration-300 ease-out",
                            isOpen && "rotate-180"
                          )}
                        />
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={contentId}
                          role="region"
                          aria-labelledby={`exp-heading-${index}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.3,
                            ease: [0.04, 0.62, 0.23, 0.98],
                          }}
                          className="overflow-hidden"
                        >
                          <div className="pt-3 sm:pt-4 pl-10 sm:pl-12 space-y-3.5 sm:space-y-4">
                            {summary && (
                              <p className="text-muted-foreground text-sm sm:text-[15px] leading-[1.75]">
                                {summary}
                              </p>
                            )}

                            {bullets.length > 0 && (
                              <ul className="space-y-2.5 sm:space-y-3">
                                {bullets.map((point, bulletIdx) => (
                                  <li
                                    key={bulletIdx}
                                    className="flex items-start gap-2.5 text-sm sm:text-[15px] text-muted-foreground leading-[1.72]"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary/70 shrink-0"
                                    />
                                    <span>{point}</span>
                                  </li>
                                ))}
                              </ul>
                            )}

                            {techs.length > 0 && (
                              <div className="pt-2 sm:pt-3">
                                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                  {techs.map((tech) => (
                                    <div
                                      key={tech}
                                      className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full border border-border/80 bg-card/65 hover:bg-card hover:border-primary/40 text-[11.5px] sm:text-xs font-medium text-foreground/90 transition-all duration-200 select-none"
                                    >
                                      <TechIcon
                                        name={tech}
                                        className="w-3.5 h-3.5 shrink-0"
                                      />
                                      <span>{tech}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
