import type { FieldEditTarget } from '../hooks/use-editor-field-edit';

function pickRandom<T>(arr: Array<T>): T {
  if (arr.length === 0) {
    throw new Error('pickRandom requires a non-empty array');
  }
  const index = Math.floor(Math.random() * arr.length);
  const value = arr[index];
  if (value === undefined) {
    // Guard for TypeScript's sake; unreachable due to length check above
    throw new Error('pickRandom selected an out-of-bounds index');
  }
  return value;
}

export function getInstructionPlaceholderForTarget(
  target: FieldEditTarget
): string {
  if (target.kind === 'welcome') {
    if (target.field === 'title') {
      return pickRandom([
        'Make the title punchier and benefit-led',
        'Shorten to 6–8 words, action-oriented',
        'Add urgency without sounding pushy',
        'Make it friendlier and less formal',
        'Clarify the value in plain language',
        'Make the promise concrete and specific',
        'Improve clarity; keep brand voice confident',
        'Experiment with a question-style headline',
        'Try a curiosity gap without being vague',
        'Make it feel more "for me" (personalized)',
      ]);
    }
    if (target.field === 'subtitle') {
      return pickRandom([
        'Tighten up; keep it under 14 words',
        'Explain what they get after finishing',
        'Make this more approachable and warm',
        'Reduce jargon; plain-English rewrite',
        'Lead with outcome; remove filler words',
        'Make it supportive and encouraging',
        'Add a subtle credibility cue',
        'Clarify who this is for',
        'Make it scan-friendly in 1 line',
        'Improve rhythm and readability',
      ]);
    }
    if (target.field === 'ctaLabel') {
      return pickRandom([
        'Make the CTA more motivating',
        'Use a first‑person CTA ("Show me…")',
        'Shorten to 2–3 words; high intent',
        'Make it sound like a next step',
        'Match tone to brand (friendly)',
        'Test a curiosity CTA',
        'Clarify what happens next',
        'Make it feel rewarding',
        'Reduce friction words',
        'Make it specific to results',
      ]);
    }
  }

  if (target.kind === 'question') {
    if (target.field === 'prompt') {
      return pickRandom([
        'Reword for clarity; keep neutral tone',
        'Shorten without losing meaning',
        'Make it friendlier and conversational',
        'Ask one thing at a time',
        'Remove ambiguity; be specific',
        'Reduce reading level to ~8th grade',
        'Make it outcome-focused',
        'Turn this into a crisp question',
        'Avoid jargon; simpler phrasing',
        'Encourage honest answers',
      ]);
    }
    if (target.field === 'hintText') {
      return pickRandom([
        'Provide a helpful example answer',
        'Make this supportive, not leading',
        'Keep it optional and low-pressure',
        'Use a concrete, short example',
        'Clarify what details help most',
        'Keep tone encouraging',
        'Reduce to one short sentence',
        'Make it skimmable',
        'Remove filler words',
        'Offer a simple tip',
      ]);
    }
  }

  if (target.kind === 'option') {
    if (target.field === 'label') {
      return pickRandom([
        'Make this option clearer in 3–4 words',
        'Ensure options are mutually exclusive',
        'Use parallel wording across options',
        'Reduce ambiguity; be specific',
        'Make it scannable at a glance',
        'Match tone to the other options',
        'Shorten without losing meaning',
        'Avoid overlap with other choices',
        'Use user language, not jargon',
        'Keep capitalization consistent',
      ]);
    }
  }

  return pickRandom([
    'Improve clarity; keep it concise',
    'Make this friendlier and more helpful',
    'Shorten and reduce filler words',
    'Use plain language; reduce jargon',
    'Make the value more obvious',
    'Keep the tone confident and warm',
    'Encourage action without pressure',
    'Tighten phrasing; smoother rhythm',
    'Focus on the end benefit',
    'Polish for readability',
  ]);
}
