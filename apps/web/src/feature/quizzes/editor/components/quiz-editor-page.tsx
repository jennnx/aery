import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { toast } from '@aery/ui/components/sonner';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import { useQuizPersistence } from '@/feature/quizzes/editor/hooks/use-quiz-persistence';
import { useHydrateDraft } from '@/feature/quizzes/editor/hooks/use-hydrate-draft';
import { useRegisterSaver } from '@/feature/quizzes/editor/hooks/use-register-saver';
import { useQuizId } from '@/feature/quizzes/editor/hooks/use-quiz-id';
import EditorShell from './layout/editor-shell';
import PublishDialog from './publish-dialog';
import PublishSuccessModal from '@/components/PublishSuccessModal';
import CreationSplash from '@/feature/quizzes/components/creation-splash';

export default function QuizEditorPage() {
  const quizId = useQuizId();
  const creation = useQuery(api.quizzes.queries.getQuizCreationStatus, {
    quizId,
  });
  const showSplash = Boolean(
    creation &&
      (creation.state === 'pending' || creation.state === 'inProgress')
  );
  const failed = Boolean(
    creation && (creation.state === 'failed' || creation.state === 'canceled')
  );

  // ===== SETUP LIFECYCLE HOOKS =====

  // Hydrate
  useHydrateDraft(quizId);

  // Register server saver (give draft store ability to upsert mutation)
  useRegisterSaver();

  // Server + Cloud saves when draft is dirty
  useQuizPersistence();

  const status = useQuizDraftStore(s => s.status);
  const forceSave = useQuizDraftStore(s => s.forceSave);
  const draft = useQuizDraftStore(s => s.draft);
  const questions = useMemo(() => draft?.Q ?? [], [draft]);
  const selectedId = useEditorStore(s => s.selectedQuestionId);
  const selectedWelcome = useEditorStore(s => s.selectedWelcome);
  const selectQuestion = useEditorStore(s => s.selectQuestion);

  const publishDraftMutation = useMutation(api.quizzes.mutations.publishDraft);
  const deactivateMutation = useMutation(api.quizzes.mutations.deactivateQuiz);

  const quizMeta = useQuery(api.quizzes.queries.getQuizMeta, { quizId });

  const [submitting, setSubmitting] = useState(false);

  const [success, setSuccess] = useState<{
    version: number;
    releaseId: string;
  } | null>(null);

  const [successOpen, setSuccessOpen] = useState(false);

  const [publishOpen, setPublishOpen] = useState(false);

  // Splash/Error UI gates
  const gate = useMemo(() => {
    if (showSplash)
      return <CreationSplash state={creation?.state ?? 'pending'} />;
    if (failed)
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <div className="text-xl font-semibold">
              We hit a snag preparing your quiz
            </div>
            <div className="text-muted-foreground mt-2 text-sm">
              Please try again from the new quiz flow.
            </div>
          </div>
        </div>
      );
    return null;
  }, [showSplash, failed, creation?.state]);

  // Toast when generation completes
  const lastState = useRef<string | null>(null);
  useEffect(() => {
    if (!creation) return;
    const state = creation.state;
    const prev = lastState.current;
    if (
      (state === 'success' || state === 'idle') &&
      (prev === 'inProgress' || prev === 'pending')
    ) {
      toast.success('Your quiz is ready!');
    }
    lastState.current = state;
  }, [creation]);

  const onPublish = useCallback(async () => {
    setSubmitting(true);
    try {
      const saved = await forceSave();
      if (!saved.success) {
        toast.error("Couldn't save your changes");
        return;
      }
      const res = await publishDraftMutation({
        quizId,
        expectedUpdatedAt: saved.updatedAt,
      });

      if (res.ok) {
        setSuccess({ version: res.version, releaseId: res.releaseId });
        setSuccessOpen(true);
        toast.success(`Published v${res.version}`);
      } else {
        switch (res.code) {
          case 'VALIDATION_ERROR': {
            const errs = res.errors ?? ['Unknown validation error'];
            toast.error(errs[0] ?? 'There were errors validating your quiz');
            break;
          }
          case 'NO_CHANGES':
            toast.info('No changes since last release');
            break;
          case 'STALE_DRAFT':
            toast.warning('Draft is stale—reload to continue');
            break;
          default:
            toast.error(res.message ?? res.code ?? 'Publish failed');
            break;
        }
      }
    } catch {
      toast.error('Publish failed unexpectedly');
    } finally {
      setSubmitting(false);
    }
  }, [forceSave, publishDraftMutation, quizId]);

  const onDeactivate = useCallback(async () => {
    setSubmitting(true);
    try {
      const res = await deactivateMutation({ quizId });
      if (res.ok) {
        toast.success('Quiz turned off');
      } else {
        toast.error(res.message ?? res.code ?? 'Failed to deactivate');
      }
    } catch {
      toast.error('Failed to deactivate');
    } finally {
      setSubmitting(false);
    }
  }, [deactivateMutation, quizId]);

  // Ensure a selection exists when questions load or change
  useEffect(() => {
    if (selectedWelcome) return;
    const first = questions[0];
    const firstId = first ? first.id : null;
    if (!selectedId && firstId) selectQuestion(firstId);
    else if (selectedId && !questions.some(q => q.id === selectedId))
      selectQuestion(firstId);
  }, [questions, selectedId, selectQuestion, selectedWelcome]);

  if (gate) return gate;

  return (
    <div className="min-h-screen">
      <EditorShell
        onPublishClick={() => setPublishOpen(true)}
        publishDisabled={submitting || status === 'saving'}
        isPublished={Boolean(quizMeta && quizMeta.activeReleaseId)}
      />
      <PublishDialog
        open={publishOpen}
        onOpenChange={setPublishOpen}
        slug={quizMeta?.slug ?? null}
        isActive={(quizMeta?.activeReleaseId ?? null) !== null}
        isSubmitting={submitting}
        onPublish={onPublish}
        onDeactivate={onDeactivate}
      />
      <PublishSuccessModal
        open={successOpen}
        onOpenChange={setSuccessOpen}
        version={success?.version ?? null}
        releaseId={success?.releaseId ?? null}
      />
    </div>
  );
}
