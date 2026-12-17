import BlogDetailsClient from "@/components/blogs/BlogDetailsClient";
import { getAllPublishedBlogs, getBlogBySlug, resolveCmsMediaUrl } from "@/lib/cms";
import { isPopulatedAuthor } from "@org/content-renderer";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const revalidate = 60;

interface Props {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  try {
    const articles = await getAllPublishedBlogs();
    return articles.map((article) => ({
      slug: article.slug,
    }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getBlogBySlug(slug);

  if (!article) {
    return {
      title: "Blog Not Found",
      description: "The blog post you're looking for does not exist.",
    };
  }

  const authorName = isPopulatedAuthor(article.author)
    ? article.author.name
    : "Sai Manikanta";
  const coverUrl = resolveCmsMediaUrl(article.coverImage);
  const title = article.seo?.metaTitle || article.title;
  const description =
    article.seo?.metaDescription ||
    article.description ||
    `Read ${article.title} by ${authorName}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      ...(coverUrl && {
        images: [
          {
            url: coverUrl,
            width: 1200,
            height: 675,
            alt: article.title,
          },
        ],
      }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(coverUrl && { images: [coverUrl] }),
    },
  };
}

export default async function BlogDetailsPage({ params }: Props) {
  const { slug } = await params;
  const article = await getBlogBySlug(slug);

  if (!article) {
    notFound();
  }

  return <BlogDetailsClient article={article} />;
}
