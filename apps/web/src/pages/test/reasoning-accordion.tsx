import { ReasoningAccordion } from '@aery/quiz-ui/components/reasoning-accordion';
import { useState } from 'react';

const SAMPLE_TITLED = `**Drafting project report**

I need to create a markdown report that includes a preamble, summaries, scores, next steps, and a call to action. It will be about 500 words and should mention elite DORA due to deployment frequency, low lead time, and low failure rates.

**Analyzing the data**

Looking at the metrics provided, I can see deployment frequency is high, lead time is low, and failure rates are minimal. However, I need to note the context switching and slow tracking. Onboarding takes a moderate 14 days.

**Structuring the output**

I'll include scores focused on velocity, along with 2-4 insights, next steps, and relate everything to linear.app. If there are no resources, I might add 1-2. I must keep the word count under 600.`;

const SAMPLE_UNTITLED = `Looking at this quiz about marketing effectiveness, I can see the respondent has indicated they're struggling with lead generation and conversion rates.

Their answers suggest they have a small team but ambitious goals. The budget constraints mentioned in question 3 align with the DIY approach they selected for content creation.

I should focus the results on actionable, low-cost strategies that can be implemented immediately without requiring additional headcount.`;

const SAMPLE_SHORT = `**Quick analysis**

This is a short reasoning block to test minimal content.`;

export default function TestReasoningAccordionPage() {
  const [openStates, setOpenStates] = useState({
    initializer: true,
    streaming: true,
    titled: true,
    untitled: true,
    short: true,
  });

  const toggle = (key: keyof typeof openStates) => {
    setOpenStates(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <h1 className="text-2xl font-bold text-foreground">Reasoning Accordion Test</h1>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground/80">Initializer (no content yet)</h2>
          <ReasoningAccordion
            reasoningText={null}
            streamStatus="streaming"
            isOpen={openStates.initializer}
            onToggle={() => toggle('initializer')}
          />
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground/80">Streaming with content</h2>
          <ReasoningAccordion
            reasoningText={SAMPLE_TITLED}
            streamStatus="streaming"
            isOpen={openStates.streaming}
            onToggle={() => toggle('streaming')}
          />
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground/80">Complete - Titled sections</h2>
          <ReasoningAccordion
            reasoningText={SAMPLE_TITLED}
            streamStatus="complete"
            isOpen={openStates.titled}
            onToggle={() => toggle('titled')}
          />
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground/80">
            Complete - Untitled paragraphs
          </h2>
          <ReasoningAccordion
            reasoningText={SAMPLE_UNTITLED}
            streamStatus="complete"
            isOpen={openStates.untitled}
            onToggle={() => toggle('untitled')}
          />
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground/80">Complete - Short content</h2>
          <ReasoningAccordion
            reasoningText={SAMPLE_SHORT}
            streamStatus="complete"
            isOpen={openStates.short}
            onToggle={() => toggle('short')}
          />
        </section>
      </div>
    </div>
  );
}
