import type { QuizDraftPayload, ResultsMode } from "@aery/types";

export function createDefaultDraft(opts?: {
  mode?: ResultsMode;
}): QuizDraftPayload {
  const mode: ResultsMode = opts?.mode ?? "ai-predefined";
  const draft = {
    Q: [],
    L: { results: { mode } },
    C: {},
  } satisfies QuizDraftPayload;
  return draft;
}
