"use client";

import type { FormatedProject } from "@/app/projects/page";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React, { useRef } from "react";
import SectionHeader, { HighlightPill } from "./SectionHeader";
import { TechIcon } from "./TechIcon";

interface FeaturedWorkSectionProps {
  projects: FormatedProject[];
}

export default function FeaturedWorkSection({
  projects = [],
}: FeaturedWorkSectionProps) {
  const featured = projects.slice(0, 4);
  if (featured.length === 0) return null;

  return <FeaturedWorkSectionContent featured={featured} />;
}

function FeaturedWorkSectionContent({
  featured,
}: {
  featured: FormatedProject[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const leftProjects = featured.filter((_, i) => i % 2 === 0);
  const rightProjects = featured.filter((_, i) => i % 2 === 1);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 85,
    damping: 24,
    restDelta: 0.001,
  });

  const yLeft = useTransform(smoothProgress, [0, 1], [0, -25]);
  const yRight = useTransform(smoothProgress, [0, 1], [40, -60]);

  return (
    <section id="work" ref={containerRef} className="unique-section">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 md:mb-16">
          <SectionHeader
            badge="FEATURED WORK"
            title={
              <>
                Selected{" "}
                <HighlightPill variant="sky">projects</HighlightPill> &amp;{" "}
                <HighlightPill variant="indigo">craft.</HighlightPill>
              </>
            }
          />

          <Link
            href="/projects"
            className="hover-link group hidden md:inline-flex items-center gap-2 text-xs sm:text-sm font-mono font-semibold text-foreground hover:text-primary transition-colors pb-1"
          >
            <span>View All Projects</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 lg:gap-14 items-start">
          <motion.div
            style={{ y: yLeft }}
            className="space-y-10 sm:space-y-14 lg:space-y-20"
          >
            {leftProjects.map((project, idx) => {
              const originalIndex = idx * 2;
              return (
                <ProjectCard
                  key={project._id}
                  project={project}
                  index={originalIndex}
                />
              );
            })}
          </motion.div>

          <motion.div
            style={{ y: yRight }}
            className="space-y-10 sm:space-y-14 lg:space-y-20 md:pt-28 lg:pt-44"
          >
            {rightProjects.map((project, idx) => {
              const originalIndex = idx * 2 + 1;
              return (
                <ProjectCard
                  key={project._id}
                  project={project}
                  index={originalIndex}
                />
              );
            })}
          </motion.div>
        </div>

        <div className="mt-12 text-center md:hidden">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-border/80 bg-card/85 text-xs font-mono font-semibold text-foreground shadow-2xs hover:bg-primary hover:text-primary-foreground transition-all duration-300"
          >
            <span>View All Projects</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function ProjectCard({
  project,
  index,
}: {
  project: FormatedProject;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 45, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.18 }}
      transition={{
        duration: 0.65,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      <Link
        href={`/projects/${project.slug}`}
        className="hover-link group block overflow-hidden rounded-3xl border border-border/80 bg-card/75 hover:bg-card hover:border-primary/40 p-4 sm:p-5 transition-all duration-300 ease-out hover:-translate-y-1.5"
      >
        <div className="relative aspect-16/10 w-full overflow-hidden rounded-2xl bg-muted/30 border border-border/50 mb-4">
          {project.mainImage && (
            <Image
              src={project.mainImage}
              alt={
                project.mainImageAlt ||
                `${project.title} - Featured project preview`
              }
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 600px"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
          )}
          <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-md font-mono text-[10px] font-semibold text-white tracking-wider">
            {String(index + 1).padStart(2, "0")}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mb-1.5">
          <h3 className="font-heading font-semibold text-base sm:text-lg text-foreground tracking-tight group-hover:text-primary transition-colors duration-200">
            {project.title}
          </h3>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border/70 bg-muted/60 text-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-all duration-300">
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>

        {project.overview && (
          <p className="text-[14px] sm:text-[15px] text-muted-foreground line-clamp-2 leading-[1.68] mb-3.5">
            {project.overview}
          </p>
        )}

        {project.toolsAndLanguages && project.toolsAndLanguages.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-border/50">
            {project.toolsAndLanguages.slice(0, 4).map((tech) => (
              <div
                key={tech.id || tech.title}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-border/70 bg-muted/50 text-[10px] sm:text-[11px] font-medium text-foreground/85"
              >
                <TechIcon
                  name={tech.title}
                  image={tech.image}
                  className="w-3 h-3 shrink-0"
                />
                <span>{tech.title}</span>
              </div>
            ))}
            {project.toolsAndLanguages.length > 4 && (
              <span className="text-[10px] text-muted-foreground font-mono font-medium pl-0.5">
                +{project.toolsAndLanguages.length - 4}
              </span>
            )}
          </div>
        )}
      </Link>
    </motion.div>
  );
}
