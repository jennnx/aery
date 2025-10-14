import type { QuestionDraft } from '@aery/types';
import { Field } from '@aery/ui/components/field';
import { Input } from '@aery/ui/components/input';
import { Wrench } from 'lucide-react';
import { useAuthState } from '@/hooks/use-auth-state';
import { useQuizDraftStore } from '../../hooks/use-quiz-draft-store';
import { CanvasLayout } from '../layout/canvas-layout';
import { BuildPreview } from '../ui/build-preview';
import { CanvasSection } from '../ui/canvas-section';
import { MagicInput } from '../ui/magic-input';
import { SectionHeader } from '../ui/section-header';
import { CommonSettingsEditor } from './common-settings-editor';
import { LikertQuestionEditor } from './likert-question-editor';
import { MultiQuestionEditor } from './multi-question-editor';
import { NumberQuestionEditor } from './number-question-editor';
import { QuestionMediaManager } from './question-images-control';
import { SingleQuestionEditor } from './single-question-editor';
import { TextQuestionEditor } from './text-question-editor';

function CommonHeader({ question, index }: { question: QuestionDraft; index: number }) {
  const { activeBusinessProfileId } = useAuthState();
  const quizId = useQuizDraftStore(s => s.quizId);

  if (!(activeBusinessProfileId && quizId)) {
    return (
      <div className="space-y-4">
        <SectionHeader
          icon={Wrench}
          pillLabel="Build"
          title="Compose your question"
          subtitle="Edit the question with AI assistance."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        icon={Wrench}
        pillLabel="Build"
        title="Compose your question"
        subtitle="Edit the question with AI assistance."
        cta={{
          label: 'Magic Edit',
          tooltip: 'Edit this entire question with AI assistance',
          businessProfileId: activeBusinessProfileId,
          quizId,
          questionId: question.id,
          questionTitle: `QuestionDraft ${index + 1}`,
        }}
      />
    </div>
  );
}

function QuestionSection({ q, index }: { q: QuestionDraft; index: number }) {
  const setPrompt = useQuizDraftStore(s => s.updatePrompt);
  const { activeBusinessProfileId } = useAuthState();
  const quizId = useQuizDraftStore(s => s.quizId);

  return (
    <CanvasSection title={`QuestionDraft ${index + 1}`}>
      <Field>
        {activeBusinessProfileId && quizId ? (
          <MagicInput
            value={q.prompt ?? ''}
            onChange={v => setPrompt(q.id, v)}
            placeholder="Enter your question..."
            businessProfileId={activeBusinessProfileId}
            quizId={quizId}
            target={{
              kind: 'question',
              questionId: q.id,
              field: 'prompt',
            }}
          />
        ) : (
          <Input
            value={q.prompt}
            onChange={e => setPrompt(q.id, e.target.value)}
            placeholder="Enter your question..."
          />
        )}
      </Field>
    </CanvasSection>
  );
}

export function AnswerSection({ q }: { q: QuestionDraft }) {
  return (
    <CanvasSection title="Configure answer">
      {(() => {
        switch (q.type) {
          case 'single':
            return <SingleQuestionEditor question={q} />;
          case 'multi':
            return <MultiQuestionEditor question={q} />;
          case 'likert':
            return <LikertQuestionEditor question={q} />;
          case 'text':
            return <TextQuestionEditor question={q} />;
          case 'number':
            return <NumberQuestionEditor question={q} />;
        }
      })()}
    </CanvasSection>
  );
}

export function BuildCanvas({ question, index }: { question: QuestionDraft; index: number }) {
  const q = question;

  return (
    <CanvasLayout>
      <div className="flex h-full w-full gap-8">
        {/* Main Editor (Left) */}
        <div className="mx-auto h-full max-w-sm flex-1 md:max-w-2xl">
          {/* Common header now inside left editor */}
          <div className="space-y-4 pb-4 @xl:space-y-6 @3xl:space-y-8">
            <CommonHeader question={q} index={index} />
            <QuestionSection q={q} index={index} />
            <CommonSettingsEditor q={q} />
            <AnswerSection q={q} />
            <CanvasSection
              title="Media"
              subtitle="Illustrate the question with an optional hero image or a four-image grid."
            >
              <QuestionMediaManager question={q} />
            </CanvasSection>
          </div>
        </div>
        {/* Preview (Right) - Sticky positioned to stay in place while scrolling */}
        <div className="sticky top-12 h-[calc(100vh-12rem)] w-full max-w-[40%] flex-shrink-0 self-start border border-slate-200 bg-white shadow-sm lg:w-[480px] lg:max-w-none 2xl:w-[560px]">
          <BuildPreview question={q} index={index} />
        </div>
      </div>
    </CanvasLayout>
  );
}
