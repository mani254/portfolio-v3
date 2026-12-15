import {
  isPopulatedAuthor,
  isPopulatedCategory,
  resolveMediaInfo,
} from "@org/content-renderer";
import type { Article } from "@org/shared";
import { Clock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function BlogCard({ article }: { article: Article }) {
  const cover = resolveMediaInfo(article.coverImage, "card", article.title);
  const authorName = isPopulatedAuthor(article.author)
    ? article.author.name
    : "Sai Manikanta";
  const categories = (article.categories ?? []).filter(isPopulatedCategory);
  const readTimeLabel = article.readingTime
    ? `${article.readingTime} min read`
    : "5 min read";

  return (
    <Link
      href={`/blogs/${article.slug}`}
      className="group flex flex-col bg-card/75 border border-border/80 rounded-2xl overflow-hidden hover:border-primary/40 hover:bg-card transition-all duration-300 hover:-translate-y-0.5"
    >
      <div className="relative h-48 sm:h-54 w-full overflow-hidden bg-muted">
        {cover.url ? (
          <Image
            src={cover.url}
            alt={cover.alt || article.title || "Blog cover image"}
            fill
            unoptimized
            className="object-cover transition-transform duration-700 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-primary/5">
            <span className="text-primary/40 font-semibold">
              {article.title.charAt(0)}
            </span>
          </div>
        )}

        <div className="absolute top-4 left-4 flex gap-2 flex-wrap z-10">
          {article.isFeatured && (
            <span className="bg-primary text-primary-foreground font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full">
              Featured
            </span>
          )}
          {categories.slice(0, 2).map((cat) => (
            <span
              key={cat.id}
              className="bg-background/90 backdrop-blur-sm text-foreground text-xs font-medium px-2.5 py-1 rounded-full border border-border/60"
            >
              {cat.name}
            </span>
          ))}
        </div>
      </div>

      <div className="p-6 flex flex-col grow relative z-10">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mb-3 font-mono">
          <span className="text-primary font-medium">{authorName}</span>
          <div className="w-1 h-1 rounded-full bg-border" />
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{readTimeLabel}</span>
          </div>
        </div>

        <h3 className="font-heading text-lg sm:text-xl font-semibold text-foreground mb-2.5 line-clamp-2 leading-snug tracking-[-0.015em] group-hover:text-primary transition-colors">
          {article.title}
        </h3>

        {article.description && (
          <p className="text-muted-foreground text-[14.5px] sm:text-[15px] leading-[1.68] line-clamp-3 mb-4 grow">
            {article.description}
          </p>
        )}

        <div className="mt-auto pt-4 border-t border-border/60 text-sm font-medium text-primary flex items-center transition-transform group-hover:translate-x-1">
          Read article{" "}
          <span className="ml-1 transition-transform group-hover:translate-x-1">
            →
          </span>
        </div>
      </div>
    </Link>
  );
}
