import SmoothScroll from "@/components/common/SmoothScroll";
import MobileProjects from "@/components/projects/MobileProjects";
import ProjectsViewContainer from "@/components/projects/ProjectsViewContainer";
import { getAllProjects, type LexicalRichText } from "@/lib/cms";

export const revalidate = 3600;

export const metadata = {
  title: "Work",
  description: "A showcase of projects I've built — from full-stack web apps to developer tools.",
};

export interface Technology {
  id: string;
  title: string;
  image?: string;
  isBlack?: boolean;
}

export interface ProjectFeature {
  question: string;
  answer?: LexicalRichText;
}

export interface FormatedProject {
  _id: string;
  title: string;
  slug: string;
  overview?: string;
  mainImage: string;
  mainImageAlt?: string;
  keyFeatures?: ProjectFeature[];
  toolsAndLanguages?: Technology[];
}

export default async function ProjectsPage() {
  const projects = await getAllProjects();

  const formatedProjects: FormatedProject[] = projects.map((project) => ({
    _id: project.id,
    title: project.title,
    slug: project.slug,
    overview: project.overview,
    mainImage: project.mainImage || "",
    mainImageAlt: project.mainImageAlt,
    keyFeatures: project.keyFeatures,
    toolsAndLanguages: project.toolsAndLanguages,
  }));

  return (
    <SmoothScroll>
      <div className="pt-16 md:pt-0 pb-12">
        <div className="px-4 sm:px-6 md:px-12 pt-6 sm:pt-8 md:pt-12 pb-6">
          <div className="flex items-center gap-3 mb-2.5 max-w-md">
            <p className="font-mono text-[11px] font-medium text-primary tracking-[0.22em] uppercase whitespace-nowrap">
              Selected Work
            </p>
            <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-foreground tracking-[-0.025em]">
            My Projects
          </h1>
        </div>

        <div className="hidden md:block">
          <ProjectsViewContainer projects={formatedProjects} />
        </div>

        <div className="block md:hidden">
          <MobileProjects projects={formatedProjects} />
        </div>
      </div>
    </SmoothScroll>
  );
}
