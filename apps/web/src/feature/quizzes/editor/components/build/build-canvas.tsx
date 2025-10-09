import type { Question } from '@aery/types';
import { Field } from '@aery/ui/components/field.tsx';
import { Input } from '@aery/ui/components/input.tsx';
import { Wrench } from 'lucide-react';
import { useAuthState } from '@/hooks/use-auth-state';
import { useQuizDraftStore } from '../../hooks/use-quiz-draft-store';
import { CanvasLayout } from '../layout/canvas-layout.tsx';
import { BuildPreview } from '../ui/build-preview.tsx';
import { CanvasSection } from '../ui/canvas-section.tsx';
import { MagicInput } from '../ui/magic-input.tsx';
import { SectionHeader } from '../ui/section-header.tsx';
import { CommonSettingsEditor } from './common-settings-editor.tsx';
import { LikertQuestionEditor } from './likert-question-editor.tsx';
import { MultiQuestionEditor } from './multi-question-editor.tsx';
import { NumberQuestionEditor } from './number-question-editor.tsx';
import { QuestionMediaManager } from './question-images-control.tsx';
import { SingleQuestionEditor } from './single-question-editor.tsx';
import { TextQuestionEditor } from './text-question-editor.tsx';

function CommonHeader({ question, index }: { question: Question; index: number }) {
  const { activeBusinessProfileId } = useAuthState();
  const quizId = useQuizDraftStore(s => s.quizId);

  if (!(activeBusinessProfileId && quizId)) {
    return (
      <div class="space-y-4">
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
    <div class="space-y-4">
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
          questionTitle: `Question ${index + 1}`,
        }}
      />
    </div>
  );
}

function QuestionSection({ q, index }: { q: Question; index: number }) {
  const setPrompt = useQuizDraftStore(s => s.updatePrompt);
  const { activeBusinessProfileId } = useAuthState();
  const quizId = useQuizDraftStore(s => s.quizId);

  return (
    <CanvasSection title={`Question ${index + 1}`}>
      <Field>
        {activeBusinessProfileId && quizId ? (
          <MagicInput
            value={q.prompt}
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

export function AnswerSection({ q }: { q: Question }) {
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

export function BuildCanvas({ question, index }: { question: Question; index: number }) {
  const q = question;

  return (
    <CanvasLayout>
      <div class="flex h-full w-full gap-8">
        {/* Main Editor (Left) */}
        <div class="mx-auto h-full max-w-sm flex-1 md:max-w-2xl">
          {/* Common header now inside left editor */}
          <div class="space-y-4 pb-4 @xl:space-y-6 @3xl:space-y-8">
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
        <div class="sticky top-12 h-[calc(100vh-12rem)] w-full max-w-[40%] flex-shrink-0 self-start border border-slate-200 bg-white shadow-sm lg:w-[480px] lg:max-w-none 2xl:w-[560px]">
          <BuildPreview question={q} index={index} />
        </div>
      </div>
    </CanvasLayout>
  );
}
