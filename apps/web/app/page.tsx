import ExperienceSection from "@/components/common/ExperienceSection";
import FeaturedWorkSection from "@/components/common/FeaturedWorkSection";
import { HighlightPill } from "@/components/common/SectionHeader";
import Skills from "@/components/common/Skills";
import SmoothScroll from "@/components/common/SmoothScroll";
import HeroPhysicsPlayground from "@/components/home/HeroPhysicsPlayground";
import { Cpu, Download, Layers, Mail, Sparkles, Terminal } from "lucide-react";
import type { Metadata } from "next";
import {
  getAllExperiences,
  getAllProjects,
  getAllTechnologies,
  getResume,
} from "sanity-lib";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Sai Manikanta — Full-Stack & Systems Engineer",
  description:
    "Full-stack software engineer with 3+ years of experience building scalable web applications, real-time systems, and seamless user experiences.",
};

// ── What I'm Into ────────────────────────────────────────────────────────────
const WHAT_IM_INTO = [
  {
    icon: Layers,
    title: "System Design & Architecture",
    detail:
      "Clean service boundaries, resilient data models, and low-latency APIs built to scale.",
  },
  {
    icon: Cpu,
    title: "Interactive UI & Motion",
    detail:
      "Responsive interfaces, canvas physics interactions, and tactile product craft.",
  },
  {
    icon: Terminal,
    title: "Real-Time & Distributed Systems",
    detail:
      "Event-driven pipelines, live sockets, caching layers, and reliable background workers.",
  },
  {
    icon: Sparkles,
    title: "AI-Native Engineering",
    detail:
      "Integrating LLMs, structured retrieval, and agentic workflows with solid engineering rigor.",
  },
];

// ── How I Got Here (Update these points anytime) ─────────────────────────────
const HOW_I_GOT_HERE = [
  {
    label: "Curiosity & First Principles",
    text: "Started by taking apart how the web works under the hood — turning curiosity about browsers, APIs, and algorithms into real builds.",
  },
  {
    label: "Full-Stack Foundations",
    text: "Grew into owning products end-to-end across frontend interfaces, backend services, and databases — learning how feel and structure reinforce each other.",
  },
  {
    label: "Production Engineering",
    text: "Worked inside engineering teams shipping production platforms, real-time communication layers, and maintainable codebases used every day.",
  },
  {
    label: "Where I Am Now",
    text: "3+ years in, focused on joining a strong engineering team where I can solve hard problems, architect clean systems, and keep raising the bar.",
  },
];

const CORE_PILLS = [
  "System Design",
  "Architecture",
  "Clean Code",
  "Scalability",
  "User Experience",
];

export default async function Home() {
  const [technologies, resumeData, experiences, rawProjects] = await Promise.all([
    getAllTechnologies(),
    getResume(),
    getAllExperiences(),
    getAllProjects(),
  ]);

  const resumeUrl = resumeData?.resumeUrl || "/resume.pdf";

  const formattedProjects = rawProjects.map((p) => ({
    _id: p.id,
    title: p.title,
    slug: p.slug,
    overview: p.overview,
    mainImage: p.mainImage || "",
    mainImageAlt: p.mainImageAlt,
    toolsAndLanguages: p.toolsAndLanguages,
  }));

  return (
    <SmoothScroll>
      <main>
        {/* ─────────────────────────────────────────────────────── HERO */}
        <section className="relative unique-section pt-20 md:pt-8">
          {/* Top Meta Bar */}
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2 sm:mt-5 pb-8 md:pb-14">
            <div className="inline-flex items-center gap-2.5 text-sm font-medium text-foreground/90">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/70 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>
              <span>Available for Full-Time Roles</span>
            </div>

            <a
              href="mailto:msmanikanta25@gmail.com"
              className="hover-link group inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-fit"
            >
              <Mail className="w-3.5 h-3.5 text-primary transition-colors stroke-[1.8]" />
              <span>msmanikanta25@gmail.com</span>
            </a>
          </div>

          {/* ── Main Two-Column Hero Grid ──
              Mobile order:  Block 1 (Headline) -> Block 2 (Physics + Always Hold On To + Resume) -> Block 3 (What I'm Into + How I Got Here)
              Desktop order: Col 1 (Block 1 + Block 3) | Col 2 (Block 2 spanning rows) */}
          <div className="grid lg:grid-cols-[1.12fr_0.88fr] gap-10 lg:gap-x-16 lg:gap-y-12 items-start max-w-7xl mx-auto">
            {/* Block 1: Headline & Lead */}
            <div className="max-w-2xl lg:col-start-1 lg:row-start-1">
              <h1 className="font-heading leading-[1.2] tracking-[-0.03em]">
                Hello, I&apos;m Sai — a{" "}
                <HighlightPill variant="sky">
                  Full-Stack Engineer
                </HighlightPill>{" "}
                who enjoys turning complex ideas into fast, scalable systems.
              </h1>

              <p className="mt-5 text-muted-foreground leading-[1.78] text-[15.5px] sm:text-[17px]">
                With{" "}
                <HighlightPill variant="indigo">3+ years</HighlightPill> of
                experience, I work across product engineering, backend
                architecture, interactive interfaces, and AI-powered systems.
              </p>
            </div>

            {/* Block 2: Physics Playground -> Always Hold On To -> Download Resume */}
            <div className="flex flex-col items-center w-full min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-10">
              <HeroPhysicsPlayground />

              {/* Engineering Principles */}
              <div className="flex flex-col items-center gap-3 w-full max-w-sm mt-4">
                <span className="text-[11px] font-mono font-medium uppercase tracking-[0.2em] text-muted-foreground">
                  Always Hold On To
                </span>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {CORE_PILLS.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-border/80 bg-transparent text-[13px] font-normal text-foreground/90 hover:border-primary/60 hover:text-primary transition-colors cursor-default"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {/* Vertical Connector & Download Resume */}
              <div className="flex flex-col items-center mt-4">
                <div className="w-[1px] h-5 bg-border" />
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download="Sai_Manikanta_Resume.pdf"
                  className="hover-link group mt-2.5 inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-2.5 rounded-full bg-primary text-primary-foreground hover:opacity-90 hover:scale-[1.02] active:scale-95 text-sm font-semibold transition-all duration-300 cursor-pointer select-none"
                >
                  <Download className="w-4 h-4 transition-transform duration-300 group-hover:translate-y-0.5 shrink-0" />
                  <span>Download My Resume</span>
                </a>
              </div>
            </div>

            {/* Block 3: What I'm Into + How I Got Here */}
            <div className="space-y-12 max-w-2xl lg:col-start-1 lg:row-start-2">
              {/* ── What I'm Into ── */}
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <h2 className="text-lg sm:text-xl font-heading font-semibold tracking-[-0.02em] text-foreground whitespace-nowrap">
                    What I&apos;m Into
                  </h2>
                  <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
                </div>

                <div className="space-y-4">
                  {WHAT_IM_INTO.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="flex items-start gap-3.5">
                        <Icon className="mt-1 h-4 w-4 shrink-0 text-primary stroke-[1.8]" />
                        <p className="text-[15px] sm:text-[15.5px] text-muted-foreground leading-[1.72]">
                          <span className="font-semibold text-foreground">
                            {item.title}
                          </span>{" "}
                          — {item.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── How I Got Here ── */}
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <h2 className="text-lg sm:text-xl font-heading font-semibold tracking-[-0.02em] text-foreground whitespace-nowrap">
                    How I Got Here
                  </h2>
                  <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
                </div>

                <div className="relative border-l border-border/80 ml-1.5 pl-5 space-y-5">
                  {HOW_I_GOT_HERE.map((point) => (
                    <div key={point.label} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[25px] top-2 h-2 w-2 rounded-full bg-primary"
                      />
                      <h3 className="font-heading text-[15px] sm:text-base font-semibold text-foreground mb-1">
                        {point.label}
                      </h3>
                      <p className="text-[14.5px] sm:text-[15px] text-muted-foreground leading-[1.72]">
                        {point.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─────────────────────────────────────────────────── 2. SKILLS */}
        <Skills technologies={technologies} />

        {/* ─────────────────────────────────────────────── 3. EXPERIENCE */}
        <ExperienceSection experiences={experiences} />

        {/* ──────────────────────────────────────────────────── 4. WORK */}
        <FeaturedWorkSection projects={formattedProjects} />
      </main>
    </SmoothScroll>
  );
}
