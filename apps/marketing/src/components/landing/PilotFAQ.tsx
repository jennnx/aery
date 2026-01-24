import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';

const faqs = [
  {
    question: "What if I don't like the quiz design?",
    answer:
      "You'll review and approve before anything goes live. We'll make revisions until you're happy.",
  },
  {
    question: 'How does the guarantee work exactly?',
    answer:
      "Before we start, we mutually agree on a specific success metric. Usually it's one of two things: a 30% lift in conversion rate (if we're replacing your lead magnet) or 1% of bouncing visitors captured (if we're adding an exit-intent quiz). We track results together. If we miss the target after 30 days, you get a full refund—no hoops, no fine print.",
  },
  {
    question: "What counts as a 'verified lead'?",
    answer:
      'Work email, non-duplicate, filtered for spam and students. Shows up in your CRM. We define exactly what counts together before launch.',
  },
  {
    question: 'Do I have to commit to $499/mo after the pilot?',
    answer:
      "No. The pilot is standalone. If you want to continue, it's month-to-month. Cancel anytime.",
  },
  {
    question: 'What if the pilot works—what happens next?',
    answer:
      "If you're happy, you can continue at $499/mo. We keep optimizing, run A/B tests, and add quizzes as needed. No long-term contract.",
  },
];

export function PilotFAQ() {
  return (
    <section className="py-24 bg-white">
      <div className="container mx-auto px-6 max-w-3xl">
        <h2 className="text-3xl font-bold text-center mb-12 text-slate-900">
          Questions about the pilot
        </h2>
        <Accordion type="single" collapsible className="w-full">
          {faqs.map(faq => (
            <AccordionItem key={faq.question} value={faq.question}>
              <AccordionTrigger className="text-left text-base md:text-lg font-medium text-slate-900">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-slate-600 leading-relaxed">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
