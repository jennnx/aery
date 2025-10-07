import { useEffect } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import type { Id } from '@aery/backend/_generated/dataModel';
import type { QuizDraftPayload } from '@aery/types';
import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';

/**
 * Registers the Convex saver with the draft store and wires lifecycle.
 * - WHY: Our state store in Zustand cannot directly call React Hooks. Thus, to give our
 *   store the ability to call the upsert mutation, we need to prove it externally.
 * - Provides a stable bridge between the app’s mutation and the store’s saver contract.
 * - Keeps start/stop lifecycle in one place; currently no-op but future-ready.
 * - Strongly typed to prevent accidental saver signature drift.
 */
export function useRegisterSaver() {
  const upsertMutation = useMutation(api.quizzes.mutations.upsertDraft);
  const registerSaver = useQuizDraftStore(s => s.registerSaver);

  useEffect(() => {
    registerSaver(
      async ({
        quizId,
        payload,
      }: {
        quizId: Id<'quizzes'>;
        payload: QuizDraftPayload;
      }) => {
        return await upsertMutation({ quizId, payload });
      }
    );
  }, [registerSaver, upsertMutation]);
}
