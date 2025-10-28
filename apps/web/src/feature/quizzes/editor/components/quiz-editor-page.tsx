import { api } from '@aery/backend/_generated/api';
import { Button } from '@aery/ui/components/button';
import { toast } from '@aery/ui/components/sonner';
import { useMutation, useQuery } from 'convex/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, unstable_usePrompt, useBeforeUnload } from 'react-router';
import CreationSplash from '@/feature/quizzes/components/creation-splash';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import { useHydrateDraft } from '@/feature/quizzes/editor/hooks/use-hydrate-draft';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useQuizId } from '@/feature/quizzes/editor/hooks/use-quiz-id';
import { useQuizPersistence } from '@/feature/quizzes/editor/hooks/use-quiz-persistence';
import { useRegisterSaver } from '@/feature/quizzes/editor/hooks/use-register-saver';
import EditorShell from './layout/editor-shell';
import PublishDialog from './publish-dialog';

export default function QuizEditorPage() {
  const quizId = useQuizId();
  const creation = useQuery(api.quizzes.queries.getQuizCreationStatus, {
    quizId,
  });
  const showSplash = Boolean(
    creation && (creation.state === 'pending' || creation.state === 'inProgress')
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
  const dirty = useQuizDraftStore(s => s.dirty);
  const questions = useMemo(() => draft?.Q ?? [], [draft]);
  const selectedId = useEditorStore(s => s.selectedQuestionId);
  const selectedWelcome = useEditorStore(s => s.selectedWelcome);
  const selectQuestion = useEditorStore(s => s.selectQuestion);

  const publishDraftMutation = useMutation(api.quizzes.mutations.publishDraft);
  const activateReleaseMutation = useMutation(api.quizzes.mutations.activateRelease);
  const deactivateMutation = useMutation(api.quizzes.mutations.deactivateQuiz);
  const retryQuizGenerationMutation = useMutation(api.quizzes.mutations.retryQuizGeneration);

  const quizMeta = useQuery(api.quizzes.queries.getQuizMeta, { quizId });
  const latestRelease = useQuery(api.quizzes.queries.getLatestRelease, { quizId });
  const hasChanges = useQuery(api.quizzes.queries.hasUnpublishedChanges, { quizId });

  const [submitting, setSubmitting] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const [publishOpen, setPublishOpen] = useState(false);

  const onRetry = useCallback(async () => {
    setRetrying(true);
    try {
      await retryQuizGenerationMutation({ quizId });
      toast.info('Retrying quiz generation...');
    } catch {
      toast.error('Failed to retry generation');
    } finally {
      setRetrying(false);
    }
  }, [retryQuizGenerationMutation, quizId]);

  // Splash/Error UI gates
  const gate = useMemo(() => {
    if (showSplash) return <CreationSplash state={creation?.state ?? 'pending'} />;
    if (failed) {
      const canRetry =
        quizMeta?.title &&
        quizMeta.title.trim() !== '' &&
        quizMeta?.purpose &&
        quizMeta.purpose.trim() !== '' &&
        quizMeta.purpose.length >= 30;

      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center space-y-8">
            <div className="text-xl font-semibold">We hit a snag preparing your quiz</div>
            <div className="flex flex-col gap-2 items-center">
              {canRetry && (
                <Button onClick={onRetry} disabled={retrying}>
                  {retrying ? 'Retrying...' : 'Retry'}
                </Button>
              )}
              <Link
                to="/quizzes/new"
                className="text-sm text-muted-foreground hover:underline pt-4"
              >
                Or try again from the new quiz flow
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return null;
  }, [showSplash, failed, creation?.state, quizMeta, onRetry, retrying]);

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

  // Handler for "Publish current changes" button - always publishes new version
  const onPublishChanges = useCallback(async () => {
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
        toast.success(`Published v${res.version}`);
      } else {
        switch (res.code) {
          case 'VALIDATION_ERROR': {
            const errs = res.errors ?? ['Unknown validation error'];
            toast.error(errs[0] ?? 'There were errors validating your quiz');
            break;
          }
          case 'NO_CHANGES': {
            toast.info('No changes since last release');
            break;
          }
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

  // Handler for toggle switch turning ON - never publishes, only activates
  const onToggleOn = useCallback(async () => {
    setSubmitting(true);
    try {
      // If no releases exist, create v1
      if (!latestRelease) {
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
          toast.success(`Published v${res.version} and turned quiz on`);
        } else {
          switch (res.code) {
            case 'VALIDATION_ERROR': {
              const errs = res.errors ?? ['Unknown validation error'];
              toast.error(errs[0] ?? 'There were errors validating your quiz');
              break;
            }
            case 'STALE_DRAFT':
              toast.warning('Draft is stale—reload to continue');
              break;
            default:
              toast.error(res.message ?? res.code ?? 'Publish failed');
              break;
          }
        }
      } else {
        // Releases exist - activate the latest one (never publish)
        const res = await activateReleaseMutation({
          quizId,
          releaseId: latestRelease.releaseId,
        });

        if (res.ok) {
          toast.success('Quiz is now live');
        } else {
          toast.error(res.message ?? res.code ?? 'Failed to activate');
        }
      }
    } catch {
      toast.error('Failed to turn quiz on');
    } finally {
      setSubmitting(false);
    }
  }, [latestRelease, forceSave, publishDraftMutation, quizId, activateReleaseMutation]);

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
    else if (selectedId && !questions.some(q => q.id === selectedId) && firstId)
      selectQuestion(firstId);
  }, [questions, selectedId, selectQuestion, selectedWelcome]);

  // Block navigation when there are unsaved changes
  useBeforeUnload(
    useCallback(
      event => {
        if (dirty) {
          event.preventDefault();
          event.returnValue = ''; // Required to show browser's native confirmation dialog
        }
      },
      [dirty]
    )
  );

  // Block in-app navigation with native browser confirm dialog
  unstable_usePrompt({
    message: 'You have unsaved changes. Are you sure you want to leave?',
    when: ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname,
  });

  if (gate) return gate;

  return (
    <div className="min-h-screen">
      <EditorShell
        onPublishClick={() => setPublishOpen(true)}
        publishDisabled={submitting || status === 'saving'}
        isPublished={Boolean(quizMeta?.activeReleaseId)}
      />
      <PublishDialog
        open={publishOpen}
        onOpenChange={setPublishOpen}
        quizId={quizId}
        slug={quizMeta?.slug ?? null}
        isActive={(quizMeta?.activeReleaseId ?? null) !== null}
        isSubmitting={submitting}
        hasUnpublishedChanges={hasChanges ?? false}
        hasAnyRelease={latestRelease !== null}
        onPublishChanges={onPublishChanges}
        onToggleOn={onToggleOn}
        onDeactivate={onDeactivate}
      />
    </div>
  );
}
