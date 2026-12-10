import Image from "next/image";
import Link from "next/link";
import { Clock } from "lucide-react";
import type { Blog } from "sanity-lib";

export default function BlogCard({ blog }: { blog: Blog }) {
  return (
    <Link
      href={`/blogs/${blog.slug}`}
      className="group flex flex-col bg-card/75 border border-border/80 rounded-2xl overflow-hidden hover:border-primary/40 hover:bg-card transition-all duration-300 hover:-translate-y-0.5"
    >
      <div className="relative h-48 sm:h-54 w-full overflow-hidden bg-muted">
        {blog.mainImage ? (
          <Image
            src={blog.mainImage}
            alt={blog.mainImageAlt || blog.title || "Blog cover image"}
            fill
            className="object-cover transition-transform duration-700 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-primary/5">
            <span className="text-primary/40 font-semibold">{blog.title.charAt(0)}</span>
          </div>
        )}

        <div className="absolute top-4 left-4 flex gap-2 flex-wrap z-10">
          {blog.series?.part && (
            <span className="bg-primary text-primary-foreground font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full">
              Part {blog.series.part}
            </span>
          )}
          {blog.categories && blog.categories.length > 0 && blog.categories.slice(0, 2).map((cat) => (
            <span
              key={cat.id}
              className="bg-background/90 backdrop-blur-sm text-foreground text-xs font-medium px-2.5 py-1 rounded-full border border-border/60"
            >
              {cat.title}
            </span>
          ))}
        </div>
      </div>

      <div className="p-6 flex flex-col grow relative z-10">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mb-3 font-mono">
          <span className="text-primary font-medium">{blog.author}</span>
          <div className="w-1 h-1 rounded-full bg-border" />
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{blog.readTime}</span>
          </div>
        </div>

        <h3 className="font-heading text-lg sm:text-xl font-semibold text-foreground mb-2.5 line-clamp-2 leading-snug tracking-[-0.015em] group-hover:text-primary transition-colors">
          {blog.title}
        </h3>

        {blog.overview && (
          <p className="text-muted-foreground text-[14.5px] sm:text-[15px] leading-[1.68] line-clamp-3 mb-4 grow">
            {blog.overview}
          </p>
        )}

        <div className="mt-auto pt-4 border-t border-border/60 text-sm font-medium text-primary flex items-center transition-transform group-hover:translate-x-1">
          Read article <span className="ml-1 transition-transform group-hover:translate-x-1">→</span>
        </div>
      </div>
    </Link>
  );
}
