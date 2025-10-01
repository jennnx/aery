# Quiz Data Model

## Overview

Aery quizzes are now described by a single conversational flow. Authors design questions (Q), presentation config (C), and a
single Results prompt that instructs the model on how to synthesize the final response. There are **no quiz types or logic
modes**—every quiz relies on this prompt for personalization.

Key terms:

- **Q** – Ordered list of authored questions that the respondent answers.
- **C** – Presentation configuration (branding, welcome copy, lead collection, etc.).
- **Results** – Prompt plus knobs (`length`, `tone`) that control how the runtime crafts the generated outcome.

## Draft payload (`QuizDraftPayload`)

Draft payloads allow partial authoring state while the editor autosaves changes:

- `Q`: array of questions; validation allows partially complete questions so authors can iterate.
- `C`: partial configuration; only the theme is required so previews render correctly.
- `sources`: optional reference material captured during ideation.
- `results`: optional Results draft. If omitted, the editor will fall back to defaults when the quiz is published.

## Release payload (`QuizReleasePayload`)

Published releases are immutable snapshots used by the hosted runtime. They enforce stricter rules:

- `Q`: array of fully valid questions (must be non-empty). Additional publish-time refinements ensure consistent branching and
  answer validation.
- `C`: fully specified configuration for the live experience.
- `sources`: optional supporting material exposed to the runtime.
- `results`: required Results configuration. The prompt must contain non-whitespace characters and stay within the max length.

## Results configuration

```
Results {
  prompt: string; // instructions for the model (<= 4000 characters)
  knobs: {
    length: 'short' | 'medium' | 'long';
    tone: 'professional' | 'friendly' | 'bold' | 'playful';
  };
}
```

Authors can seed the prompt with context, structure hints, or formatting requirements. The runtime injects respondent answers
and business profile details so the model can craft a tailored result.

## Submission results

Runtime generations conform to `SubmissionResultSchema`:

```
SubmissionResult {
  renderedMarkdown: string; // markdown sent to the client
  cacheHit?: boolean;
  genModel?: string;
  genLatencyMs?: number;
  promptHash?: string;
  tokenUsage?: {
    inputTokens: number;
    outputTokens: number;
  };
}
```

The schema intentionally mirrors Convex storage (`submissions.result`) so analytics and audits have a single source of truth.
