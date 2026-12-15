"use client";

import { RichTextContent } from "@/components/common/RichTextContent";
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { LexicalRichText } from "@/lib/cms";

interface KeyFeatureItemProps {
  question: string;
  answer?: LexicalRichText;
  value: string;
}

export default function KeyFeatureItem({
  question,
  answer,
  value,
}: KeyFeatureItemProps) {
  return (
    <AccordionItem
      value={value}
      className="bg-card/75 border border-border/80 rounded-xl px-6 mb-4 overflow-hidden data-[state=open]:border-primary/45 transition-all duration-300"
    >
      <AccordionTrigger className="hover:no-underline py-3 outline-none ring-0 border-0">
        <h5 className="font-semibold">{question}</h5>
      </AccordionTrigger>
      <AccordionContent>
        <div className="text-muted-foreground leading-[1.78] text-[15.5px]">
          <RichTextContent value={answer} />
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
