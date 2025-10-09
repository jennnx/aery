// biome-ignore-all lint/suspicious/noArrayIndexKey: marketing component with static array list ordering
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@aery/ui/components/accordion';
import { SectionHeader } from '@/components/section-header';
import { Markdown } from '@/components/ui/markdown';
import { siteConfig } from '@/lib/config';

export function FAQSection() {
  const { faqSection } = siteConfig;

  return (
    <section
      id="faq"
      className="relative flex w-full flex-col items-center justify-center gap-12 pb-16"
    >
      <SectionHeader>
        <h2 className="text-center text-3xl font-medium tracking-tighter text-balance md:text-4xl">
          {faqSection.title}
        </h2>
        <p className="text-muted-foreground text-center font-medium text-balance">
          {faqSection.description}
        </p>
      </SectionHeader>

      <div className="mx-auto w-full max-w-3xl px-6 md:px-10">
        <Accordion type="single" collapsible={true} className="grid w-full gap-3 border-b-0">
          {faqSection.faQitems.map((faq, index) => (
            <AccordionItem key={index} value={index.toString()} className="grid gap-2 border-0">
              <AccordionTrigger className="bg-accent/70 border-border data-[state=open]:ring-primary/20 group cursor-pointer rounded-lg border px-4 py-3.5 text-left no-underline backdrop-blur hover:no-underline data-[state=open]:ring">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-primary bg-accent/50 rounded-lg border p-4 backdrop-blur">
                <Markdown className="prose prose-invert max-w-none leading-relaxed">
                  {faq.answer}
                </Markdown>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
