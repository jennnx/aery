import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';

const faqs = [
  {
    question: 'What is the $2k pilot?',
    answer:
      'A 30-day done-for-you engagement. We build and deploy a high-converting quiz on your site. You approve it once and watch the leads come in.',
  },
  {
    question: 'What do I need to prepare?',
    answer:
      'Nothing. One 30-minute call to understand your business, then we handle everything. You just review and approve before launch.',
  },
  {
    question: 'How do you guarantee results?',
    answer:
      'Two guarantees, both simple: (1) Exit-intent quiz captures 1% of bouncing visitors. (2) Lead magnet replacement beats your current conversion by 30%. Miss either target? Full refund.',
  },
  {
    question: 'What happens after the pilot?',
    answer:
      'Continue at $499/month for ongoing optimization, A/B testing, and priority support. No commitment—cancel anytime.',
  },
  {
    question: 'What kind of companies is this for?',
    answer:
      'B2B SaaS, 20-500 employees, sales-led GTM, 6,000+ monthly visitors, using HubSpot or Salesforce.',
  },
  {
    question: 'How long does setup take?',
    answer:
      'Kickoff to live quiz: 5-7 business days. The 30-day pilot starts when the quiz goes live.',
  },
  {
    question: 'How can I get in touch?',
    answer: 'Take the fit-check quiz or email hello@tryaery.com. We respond within 12 hours.',
  },
];

export function FAQ() {
  return (
    <section className="py-24 bg-white">
      <div className="container mx-auto px-6 max-w-3xl">
        <h2 className="text-3xl font-bold text-center mb-12 text-slate-900">
          Frequently Asked Questions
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
