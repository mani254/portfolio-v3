import { cache } from "react";
import { resolveMediaInfo, type SerializedLexicalEditorState } from "@org/content-renderer";
import type {
  Article,
  Author,
  Category,
  Education,
  Experience,
  Media,
  Project,
  Resume,
  Technology,
} from "@org/shared";

const CMS_BASE_URL = (
  process.env.NEXT_PUBLIC_CMS_URL ||
  process.env.CMS_URL ||
  "http://localhost:3001"
).replace(/\/+$/, "");

interface PayloadListResponse<T> {
  docs: T[];
  totalDocs: number;
  limit: number;
  totalPages: number;
  page: number;
  hasPrevPage: boolean;
  hasNextPage: boolean;
}

async function cmsFetch<T>(
  path: string,
  revalidate = 60
): Promise<T | null> {
  try {
    const res = await fetch(`${CMS_BASE_URL}/api${path}`, {
      next: { revalidate },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function resolveCmsMediaUrl(
  media: string | Media | null | undefined
): string | undefined {
  const info = resolveMediaInfo(media);
  if (!info.url) return undefined;
  if (info.url.startsWith("/")) {
    return `${CMS_BASE_URL}${info.url}`;
  }
  return info.url;
}

export function resolveCmsMediaAlt(
  media: string | Media | null | undefined,
  fallback?: string
): string | undefined {
  const info = resolveMediaInfo(media);
  return info.alt || fallback;
}

export type LexicalRichText = SerializedLexicalEditorState | null | undefined;

export interface PortfolioTechnology {
  id: string;
  title: string;
  image?: string;
  description?: string;
  isBlack?: boolean;
  category?: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  slug: string;
  priority?: number;
  liveUrl?: string;
  githubUrl?: string;
  overview?: string;
  toolsAndLanguages?: PortfolioTechnology[];
  startDate?: string;
  endDate?: string;
  mainImage?: string;
  mainImageAlt?: string;
  additionalImage1?: string;
  additionalImage1Alt?: string;
  additionalImage2?: string;
  additionalImage2Alt?: string;
  description?: LexicalRichText;
  roleDescription?: LexicalRichText;
  keyFeatures?: { question: string; answer?: LexicalRichText }[];
  challengesAndLearnings?: { question: string; answer?: LexicalRichText }[];
  techStackDetails?: { title: string; description: string }[];
}

export interface PortfolioExperience {
  id: string;
  companyName: string;
  logo?: string;
  startDate: string;
  endDate?: string;
  designation: string;
  location: string;
  employmentType?: string;
  description?: LexicalRichText;
}

export interface PortfolioEducation {
  id: string;
  university: string;
  course: string;
  stream?: string;
  percentage?: string;
  startDate: string;
  endDate?: string;
  iconImage?: string;
  description?: LexicalRichText;
}

export interface PortfolioResume {
  title?: string;
  resumeUrl?: string;
}

export interface BlogCategoryItem {
  id: string;
  title: string;
  slug: string;
  description?: string;
}

function transformTechnology(tech: Technology): PortfolioTechnology {
  return {
    id: tech.id,
    title: tech.title,
    image: resolveCmsMediaUrl(tech.image),
    description: tech.description ?? undefined,
    isBlack: Boolean(tech.isBlack),
    category: tech.category ?? undefined,
  };
}

function transformProject(project: Project): PortfolioProject {
  const tools = (project.toolsAndLanguages ?? [])
    .filter((t): t is Technology => typeof t === "object" && t !== null)
    .map(transformTechnology);

  return {
    id: project.id,
    title: project.title,
    slug: project.slug,
    priority: project.priority ?? undefined,
    liveUrl: project.liveUrl ?? undefined,
    githubUrl: project.githubUrl ?? undefined,
    overview: project.overview ?? undefined,
    toolsAndLanguages: tools,
    startDate: project.startDate ?? undefined,
    endDate: project.endDate ?? undefined,
    mainImage: resolveCmsMediaUrl(project.mainImage),
    mainImageAlt: resolveCmsMediaAlt(project.mainImage, project.title),
    additionalImage1: resolveCmsMediaUrl(project.additionalImage1),
    additionalImage1Alt: resolveCmsMediaAlt(
      project.additionalImage1,
      "Additional image 1"
    ),
    additionalImage2: resolveCmsMediaUrl(project.additionalImage2),
    additionalImage2Alt: resolveCmsMediaAlt(
      project.additionalImage2,
      "Additional image 2"
    ),
    description: project.description as LexicalRichText,
    roleDescription: project.roleDescription as LexicalRichText,
    keyFeatures: (project.keyFeatures ?? []).map((f) => ({
      question: f.question,
      answer: f.answer as LexicalRichText,
    })),
    challengesAndLearnings: (project.challengesAndLearnings ?? []).map((c) => ({
      question: c.question,
      answer: c.answer as LexicalRichText,
    })),
    techStackDetails: (project.techStackDetails ?? []).map((t) => ({
      title: t.title,
      description: t.description,
    })),
  };
}

function transformExperience(exp: Experience): PortfolioExperience {
  return {
    id: exp.id,
    companyName: exp.companyName,
    logo: resolveCmsMediaUrl(exp.logo),
    startDate: exp.startDate,
    endDate: exp.endDate ?? undefined,
    designation: exp.designation,
    location: exp.location,
    employmentType: exp.employmentType ?? undefined,
    description: exp.description as LexicalRichText,
  };
}

function transformEducation(edu: Education): PortfolioEducation {
  return {
    id: edu.id,
    university: edu.university,
    course: edu.course,
    stream: edu.stream ?? undefined,
    percentage: edu.percentage ?? undefined,
    startDate: edu.startDate,
    endDate: edu.endDate ?? undefined,
    iconImage: resolveCmsMediaUrl(edu.iconImage),
    description: edu.description as LexicalRichText,
  };
}

/**
 * Recursively prefixes relative `/api/media/...` URLs on a Payload Article
 * so `@org/content-renderer` works cleanly from `apps/web`.
 */
function normalizeArticleMedia(article: Article): Article {
  const prefixUrl = (u?: string | null): string | null | undefined => {
    if (!u) return u;
    return u.startsWith("/") ? `${CMS_BASE_URL}${u}` : u;
  };

  const prefixMedia = (m: string | Media | null | undefined): string | Media | null | undefined => {
    if (!m || typeof m === "string") return m;
    const prefixedUrl = resolveCmsMediaUrl(m);
    const sizes = m.sizes
      ? {
          ...m.sizes,
          thumbnail: m.sizes.thumbnail
            ? { ...m.sizes.thumbnail, url: prefixUrl(m.sizes.thumbnail.url) }
            : m.sizes.thumbnail,
          card: m.sizes.card
            ? { ...m.sizes.card, url: prefixUrl(m.sizes.card.url) }
            : m.sizes.card,
          cover: m.sizes.cover
            ? { ...m.sizes.cover, url: prefixUrl(m.sizes.cover.url) }
            : m.sizes.cover,
        }
      : m.sizes;

    return {
      ...m,
      url: prefixedUrl ?? m.url,
      sizes,
    };
  };

  const normalizedAuthor =
    typeof article.author === "object" && article.author !== null
      ? ({
          ...article.author,
          profileImage: prefixMedia(article.author.profileImage),
        } as Author)
      : article.author;

  const normalizedSections = Array.isArray(article.sections)
    ? article.sections.map((section) => ({
        ...section,
        content: Array.isArray(section.content)
          ? section.content.map((block) => {
              if (block && typeof block === "object" && block.blockType === "image" && "image" in block) {
                return {
                  ...block,
                  image: prefixMedia(block.image as string | Media | null | undefined),
                };
              }
              return block;
            })
          : section.content,
      }))
    : article.sections;

  const normalizedRelated = Array.isArray(article.relatedArticles)
    ? article.relatedArticles.map((rel) =>
        typeof rel === "object" && rel !== null
          ? ({
              ...rel,
              coverImage: prefixMedia(rel.coverImage),
            } as Article)
          : rel
      )
    : article.relatedArticles;

  return {
    ...article,
    coverImage: prefixMedia(article.coverImage),
    author: normalizedAuthor,
    sections: normalizedSections as Article["sections"],
    relatedArticles: normalizedRelated as Article["relatedArticles"],
  };
}

export const getAllProjects = cache(async (): Promise<PortfolioProject[]> => {
  const res = await cmsFetch<PayloadListResponse<Project>>(
    "/projects?sort=priority,-startDate&limit=100&depth=2",
    3600
  );
  return (res?.docs ?? []).map(transformProject);
});

export const getProjectBySlug = cache(
  async (slug: string): Promise<PortfolioProject | null> => {
    const res = await cmsFetch<PayloadListResponse<Project>>(
      `/projects?where[slug][equals]=${encodeURIComponent(slug)}&depth=2&limit=1`,
      3600
    );
    const doc = res?.docs?.[0];
    return doc ? transformProject(doc) : null;
  }
);

export const getAllTechnologies = cache(async (): Promise<PortfolioTechnology[]> => {
  const res = await cmsFetch<PayloadListResponse<Technology>>(
    "/technologies?sort=title&limit=200&depth=1",
    3600
  );
  return (res?.docs ?? []).map(transformTechnology);
});

export const getAllExperiences = cache(async (): Promise<PortfolioExperience[]> => {
  const res = await cmsFetch<PayloadListResponse<Experience>>(
    "/experience?sort=-startDate&limit=50&depth=1",
    3600
  );
  return (res?.docs ?? []).map(transformExperience);
});

export const getAllEducation = cache(async (): Promise<PortfolioEducation[]> => {
  const res = await cmsFetch<PayloadListResponse<Education>>(
    "/education?sort=-startDate&limit=50&depth=1",
    3600
  );
  return (res?.docs ?? []).map(transformEducation);
});

export const getResume = cache(async (): Promise<PortfolioResume | null> => {
  const res = await cmsFetch<Resume>("/globals/resume?depth=1", 3600);
  if (!res) return null;
  return {
    title: res.title ?? undefined,
    resumeUrl: resolveCmsMediaUrl(res.resumePdf),
  };
});

export const getBlogCategories = cache(async (): Promise<BlogCategoryItem[]> => {
  const res = await cmsFetch<PayloadListResponse<Category>>(
    "/categories?where[isActive][equals]=true&sort=name&limit=100",
    60
  );
  return (res?.docs ?? []).map((c) => ({
    id: c.id,
    title: c.name,
    slug: c.slug,
    description: c.description ?? undefined,
  }));
});

export const getPaginatedBlogs = cache(
  async (
    page = 1,
    limit = 6,
    categorySlugOrName?: string
  ): Promise<{ articles: Article[]; total: number }> => {
    let categoryFilter = "";

    if (categorySlugOrName?.trim()) {
      const categories = await getBlogCategories();
      const matched = categories.find(
        (c) =>
          c.slug.toLowerCase() === categorySlugOrName.trim().toLowerCase() ||
          c.title.toLowerCase() === categorySlugOrName.trim().toLowerCase()
      );

      if (matched) {
        categoryFilter = `&where[categories][contains]=${encodeURIComponent(matched.id)}`;
      } else {
        return { articles: [], total: 0 };
      }
    }

    const res = await cmsFetch<PayloadListResponse<Article>>(
      `/articles?where[_status][equals]=published&where[articleType][equals]=blog&sort=-publishedAt&page=${page}&limit=${limit}&depth=2${categoryFilter}`,
      60
    );

    return {
      articles: (res?.docs ?? []).map(normalizeArticleMedia),
      total: res?.totalDocs ?? 0,
    };
  }
);

export const getAllPublishedBlogs = cache(async (): Promise<Article[]> => {
  const res = await cmsFetch<PayloadListResponse<Article>>(
    "/articles?where[_status][equals]=published&where[articleType][equals]=blog&sort=-publishedAt&limit=200&depth=2",
    60
  );
  return (res?.docs ?? []).map(normalizeArticleMedia);
});

export const getBlogBySlug = cache(async (slug: string): Promise<Article | null> => {
  const res = await cmsFetch<PayloadListResponse<Article>>(
    `/articles?where[slug][equals]=${encodeURIComponent(slug)}&where[_status][equals]=published&depth=2&limit=1`,
    60
  );
  const doc = res?.docs?.[0];
  return doc ? normalizeArticleMedia(doc) : null;
});
