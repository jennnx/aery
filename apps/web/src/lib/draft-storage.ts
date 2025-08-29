import type { Id } from "@aery/backend/_generated/dataModel";

export function storageKey(quizId: Id<"quizzes">): string {
  return `aery.draft.${quizId}`;
}
