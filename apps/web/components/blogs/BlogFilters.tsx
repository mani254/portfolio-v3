"use client";

import type { BlogCategoryItem } from "@/lib/cms";
import Link from "next/link";

interface BlogFiltersProps {
  categories: BlogCategoryItem[];
  currentCategory: string;
}

export default function BlogFilters({
  categories,
  currentCategory,
}: BlogFiltersProps) {
  return (
    <div className="sticky top-24 bg-card/75 border border-border/80 rounded-2xl p-6">
      <h3 className="font-heading text-base font-semibold text-foreground mb-4">
        Topics
      </h3>

      <div className="flex flex-wrap lg:flex-col gap-2">
        <Link
          href="/blogs"
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            !currentCategory
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          All Posts
        </Link>

        {categories.map((cat) => {
          const isActive =
            currentCategory.toLowerCase() === cat.slug.toLowerCase() ||
            currentCategory.toLowerCase() === cat.title.toLowerCase();

          return (
            <Link
              key={cat.id}
              href={`/blogs?category=${encodeURIComponent(cat.slug)}`}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground border border-transparent hover:border-border/70"
              }`}
            >
              {cat.title}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
