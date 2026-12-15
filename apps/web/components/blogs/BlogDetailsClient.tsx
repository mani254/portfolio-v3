"use client";

import {
  ArticleRenderer,
  isPopulatedArticle,
  isPopulatedCategory,
  isPopulatedTag,
} from "@org/content-renderer";
import type { Article } from "@org/shared";
import { ArrowLeft, BookOpen, Clock } from "lucide-react";
import Link from "next/link";

export default function BlogDetailsClient({ article }: { article: Article }) {
  const categories = (article.categories ?? []).filter(isPopulatedCategory);
  const tags = (article.tags ?? []).filter(isPopulatedTag);
  const related = (article.relatedArticles ?? []).filter(isPopulatedArticle);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 md:px-12 py-6 sm:py-8 md:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/blogs"
          className="inline-flex items-center text-xs sm:text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to Articles
        </Link>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/blogs?category=${encodeURIComponent(cat.slug)}`}
                className="bg-primary/10 text-primary text-xs font-semibold px-3 py-1 rounded-full border border-primary/25 hover:bg-primary/20 transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Shared Payload CMS Article & Block Renderer */}
      <ArticleRenderer
        article={article}
        articleUrlPrefix="/blogs"
        className="px-0 py-0 max-w-none"
      />

      {/* Tags */}
      {tags.length > 0 && (
        <div className="mt-12 pt-8 border-t border-border">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
            Tags &amp; Topics
          </h4>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center bg-muted/70 text-foreground text-xs font-semibold px-3 py-1.5 rounded-lg border border-border"
              >
                #{tag.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Related Articles */}
      {related.length > 0 && (
        <div className="mt-12 pt-8 border-t border-border">
          <h3 className="text-base font-bold text-foreground mb-4 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            Recommended Reading
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/blogs/${item.slug}`}
                className="group p-5 rounded-2xl border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all duration-300"
              >
                <h4 className="text-sm sm:text-base font-bold text-foreground line-clamp-2 group-hover:text-primary transition-colors mb-2">
                  {item.title}
                </h4>
                {item.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                    {item.description}
                  </p>
                )}
                {item.readingTime && (
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                    <Clock className="w-3 h-3" /> {item.readingTime} min read
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
