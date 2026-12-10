import { ContactTabs } from "@/components/contact/ContactTabs";
import { ContactTabsSkeleton } from "@/components/contact/ContactTabsSkeleton";
import { SocialLinks } from "@/components/contact/SocialLinks";
import type { Metadata } from "next";
import { Suspense } from "react";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export const metadata: Metadata = {
  title: "Contact",
  description: "Reach out regarding full-time engineering roles, technical discussions, or schedule a call.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const initialTab = (params.tab as string) || "call";

  return (
    <main className="pt-20 md:pt-12 min-h-screen pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8">
        <div className="max-w-2xl mx-auto text-center mb-10 sm:mb-12 space-y-3">
          <div className="inline-flex items-center gap-3">
            <span aria-hidden="true" className="h-px w-8 bg-border/80" />
            <p className="font-mono text-[11px] font-medium text-primary tracking-[0.22em] uppercase">
              Get in Touch
            </p>
            <span aria-hidden="true" className="h-px w-8 bg-border/80" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-[42px] font-semibold text-foreground tracking-[-0.03em] font-heading">
            Let&apos;s Connect
          </h1>
          <p className="text-[15px] sm:text-base text-muted-foreground leading-[1.75] pt-1">
            Hiring for a software engineering role, discussing architecture, or
            just want to say hello — pick whichever channel works best for you.
          </p>
          <div className="pt-3 flex items-center justify-center">
            <SocialLinks />
          </div>
        </div>

        <div className="w-full">
          <Suspense fallback={<ContactTabsSkeleton />}>
            <ContactTabs initialTab={initialTab} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
