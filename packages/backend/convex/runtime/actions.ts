'use node';

import {
  AnswerSchema,
  QuestionReleaseSchema,
  renderHumanReadableAnswer,
  renderHumanReadableQuestion,
} from '@aery/types';
import { compile } from '@mdx-js/mdx';
import { generateText } from 'ai';
import { zid } from 'convex-helpers/server/zod';
import z from 'zod';
import { api } from '../_generated/api';
import { ai } from '../lib/ai';
import { zAction } from '../utils/zod';
import { buildResultsRuntimeSystem } from './prompts';

// ============================================================================
// Quiz Result Generation
// ============================================================================

/**
 * Generates a personalized quiz result by synthesizing the respondent's answers
 * using the author-defined results prompt and business profile context.
 *
 * Args:
 * - resultsString: The author-defined prompt that instructs how to analyze answers
 * - quizTitle: The quiz title for context
 * - quizPurpose: The quiz purpose for context
 * - businessProfileSummary: 3-4 sentence summary of the business (from profiling pipeline)
 * - questions: Array of quiz questions with id, type, and prompt text
 * - answers: Array of respondent answers (may be null, strings, numbers, objects, or arrays)
 *
 * Returns the generated result as Markdown-formatted string.
 */
// local answer schemas removed in favor of shared AnswerSchema

/**
 * Shared helper that generates result content from context and answers.
 * Used by both public runtime and authenticated preview actions.
 */
async function generateResultContent(params: {
  context: {
    resultsPrompt: string;
    quizTitle: string;
    quizPurpose: string;
    businessSummary: string;
    questions: unknown[];
  };
  answers: Array<z.infer<typeof AnswerSchema> | null>;
}): Promise<{ content: string; code: string }> {
  const { context, answers } = params;

  const system = buildResultsRuntimeSystem({
    title: context.quizTitle,
    purpose: context.quizPurpose,
    businessSummary: context.businessSummary,
    resultsPrompt: context.resultsPrompt,
  });

  const lines: string[] = [];
  lines.push('These are the questions and answers from this session:');
  lines.push('');
  for (let i = 0; i < context.questions.length; i += 1) {
    const qUnknown = context.questions[i];
    const parsed = QuestionReleaseSchema.safeParse(qUnknown);
    if (!parsed.success) continue;
    const q = parsed.data;
    const a = i < answers.length ? answers[i] : undefined;
    lines.push(`<question_${i + 1}>`);
    lines.push(renderHumanReadableQuestion(q, i));
    lines.push('');
    lines.push('User answered:');
    lines.push(renderHumanReadableAnswer(a, q));
    lines.push(`</question_${i + 1}>`);
    lines.push('');
  }
  const prompt = lines.join('\n');

  const { text } = await generateText({
    model: ai.defaultModel(),
    system,
    prompt,
  });

  const content = (text ?? '').trim();

  // Compile MDX to executable code for client-side rendering
  const code = String(await compile(content, { outputFormat: 'function-body' }));

  return { content, code };
}

export const generateQuizResult = zAction({
  args: {
    releaseId: zid('quizReleases'),
    answers: z.array(z.union([AnswerSchema, z.null()])),
  },
  returns: z.object({ content: z.string(), code: z.string() }),
  handler: async (ctx, args): Promise<{ content: string; code: string }> => {
    // Load server-side context via zQuery (ownership validated in query)
    const context: {
      resultsPrompt: string;
      quizTitle: string;
      quizPurpose: string;
      businessSummary: string;
      questions: unknown[];
    } = await ctx.runQuery(api.runtime.queries.getResultsRuntimeContext, {
      releaseId: args.releaseId,
    });

    return generateResultContent({ context, answers: args.answers });
  },
});

/**
 * Generates a personalized quiz result from a draft for preview purposes.
 * This action requires authentication and validates quiz ownership.
 * Unlike the public runtime version, this works with quizDrafts and requires
 * the user to be logged in as the quiz owner.
 */
export const generateQuizResultPreview = zAction({
  args: {
    quizId: zid('quizzes'),
    answers: z.array(z.union([AnswerSchema, z.null()])),
  },
  returns: z.object({ content: z.string(), code: z.string() }),
  handler: async (ctx, args): Promise<{ content: string; code: string }> => {
    // Load server-side context via zQuery (auth + ownership validated in query)
    const context: {
      resultsPrompt: string;
      quizTitle: string;
      quizPurpose: string;
      businessSummary: string;
      questions: unknown[];
    } = await ctx.runQuery(api.runtime.queries.getResultsPreviewContext, {
      quizId: args.quizId,
    });

    return generateResultContent({ context, answers: args.answers });
  },
});

export const testMDX = zAction({
  args: {},
  handler: async () => {
    const mdxSource = `<Preamble
  title="Your Marketing Automation Readiness Report"
  subtitle="Based on your responses about team size, current tools, and growth goals"
/>

<Snapshot badge="TL;DR">
You have a solid foundation for marketing automation, but you're doing a lot of manual work that could be automated. Your biggest opportunity is lead qualification—you're capturing leads but not prioritizing them effectively.
</Snapshot>

## What We Found

Based on your quiz responses, your team of 12 is typical for a Series A SaaS company at your stage. You're using HubSpot for CRM and have basic email automation set up, which puts you ahead of about 60% of companies your size.

However, we noticed a few patterns that suggest you're leaving revenue on the table:

- You mentioned spending 5+ hours per week manually reviewing and qualifying inbound leads
- Your team doesn't have a systematic way to score or prioritize leads
- Follow-up is mostly manual, which means response time varies widely

The good news? These are all solvable problems, and the infrastructure you already have makes implementation straightforward.

## Your Readiness Scores

<ScoreGroup title="Assessment Breakdown">
  <Score value={85} label="Technical Infrastructure" band="High" hint="HubSpot + existing automation" />
  <Score value={72} label="Team Capability" band="Intermediate" hint="Motivated but stretched thin" />
  <Score value={58} label="Process Maturity" band="Low" hint="Ad-hoc qualification" />
</ScoreGroup>

**Technical Infrastructure (85/100):** You're already using HubSpot with API access, and your engineering team has bandwidth to implement integrations. This is a strong foundation.

**Team Capability (72/100):** Your marketing team understands the value of automation and has successfully launched campaigns before. The learning curve here will be minimal.

**Process Maturity (58/100):** This is your biggest gap. Without documented lead scoring criteria or qualification workflows, you're relying on individual judgment, which doesn't scale.

<Highlight variant="success" title="Quick Win: Automated Lead Scoring">
Since you already capture 8-10 data points per lead (company size, role, tech stack, urgency), you can deploy predictive lead scoring **this week**. Companies similar to yours see 40% more demos booked in the first month just from better prioritization.
</Highlight>

## Recommended Next Steps

We'd suggest tackling this in phases rather than trying to automate everything at once:

**Phase 1 (Weeks 1-2): Lead Scoring**
Set up automated scoring based on the signals you're already capturing. This doesn't require new forms or questions—just a scoring model that runs in the background and tags leads in HubSpot as "hot," "warm," or "cold."

You mentioned your sales team currently responds to leads within 2-4 hours on average. With scoring in place, you can get hot leads to under 30 minutes while still maintaining good follow-up on the rest.

**Phase 2 (Weeks 3-4): Personalized Follow-Up**
Right now, everyone who fills out your contact form gets the same email. With the data you're collecting, you could send different emails based on company size, industry, or pain points mentioned. This isn't complicated—it's just conditional logic in HubSpot.

**Phase 3 (Month 2): Nurture Sequences**
For leads that aren't ready to talk to sales yet, set up automated nurture tracks that provide value over time. You mentioned creating a lot of content—this is how you make that content work harder for you.

## Why This Matters Now

You're at an inflection point. At 12 people, you can still get away with manual processes. But if you hit your growth goals for next year (sounds like you're targeting 20-25 headcount), the current approach will break.

The cost of implementing this now: roughly 10-15 hours of setup plus ongoing iteration.

The cost of waiting: your sales team will spend more and more time on unqualified leads, your close rate will suffer, and you'll need to hire additional SDRs sooner than necessary.

## Resources to Help You Get Started

If you decide to move forward, here are a few resources that will save you time:

- **HubSpot's Lead Scoring Setup Guide** has templates you can customize for B2B SaaS
- **Our Lead Qualification Framework** (based on analyzing 500+ SaaS companies) helps you identify which signals actually predict deal closure
- **Email Sequence Templates** for different company sizes and use cases

The key is to start simple and iterate based on what you learn.`;

    const code = String(await compile(mdxSource, { outputFormat: 'function-body' }));
    return code;
  },
});
