import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';

const faqs = [
  {
    question: 'What is Aery?',
    answer:
      'Aery is an AI app that helps you create and deploy high-converting lead magnet quizzes with ease.',
  },
  {
    question: 'What key features does Aery provide?',
    answer:
      'Aery helps you research and brainstorm effective quiz ideas from just your website URL. It also provides an intuitive AI-based editor to tweak your quiz, and lets you publish your quiz with one click. Plus, incoming leads are scored and synced in real-time.',
  },
  {
    question: 'What kind of prior knowledge do I need?',
    answer:
      'We made Aery as intuitive as possible to use. No coding skills, design skills, or research skills required.',
  },
  {
    question: 'How do I share a quiz made on Aery? Can I use it on my website?',
    answer:
      'Aery gives you two simple ways to share your quiz. You can either use the link to our hosted platform, or embed the quiz on your site. All major website providers (Squarespace, Webflow, Framer, Shopify, etc.) are compatible.',
  },
  {
    question: 'Do you offer a free trial?',
    answer: 'We offer a 14-day free trial on all our plans. Start for free today with zero-risk!',
  },
  {
    question: 'What is the 15-minute live build demo?',
    answer:
      "We'll set up your account and build and publish your first quiz in a video call together. Nothing for you to prepare, and totally free of charge. This is also a great time to get any questions or custom requests answered.",
  },
  {
    question: 'I have more questions. How can I get in touch?',
    answer:
      "Email us at hello@tryaery.com. We'll get back to you in 24 hours. In the meanwhile, start your trial now for completely free.",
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
