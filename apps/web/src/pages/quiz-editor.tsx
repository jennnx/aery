import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import EditorShell from '@/components/editor/editor-shell';
import PublishSuccessModal from '@/components/PublishSuccessModal';
import PublishDialog from '@/components/editor/publish-dialog';
import { toast } from '@aery/ui/components/sonner';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useEditorStore } from '@/hooks/use-editor-store';
import { useQuizPersistence } from '@/hooks/use-quiz-persistence';
import { useHydrateDraft } from '@/hooks/use-hydrate-draft';
import { useRegisterSaver } from '@/hooks/use-register-saver';

export default function QuizEditorPage() {
  const params = useParams<Record<'id', string | undefined>>();
  const id = params.id;
  if (!id) {
    throw new Error('Missing quiz id in route');
  }
  const quizId = id as Id<'quizzes'>;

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

  const [publishOpen, setPublishOpen] = useState(false);

  // Ensure a selection exists when questions load or change
  useEffect(() => {
    const first = questions[0];
    const firstId = first ? first.id : null;
    if (!selectedId && firstId) selectQuestion(firstId);
    else if (selectedId && !questions.some(q => q.id === selectedId))
      selectQuestion(firstId);
  }, [questions, selectedId, selectQuestion]);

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
