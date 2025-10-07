import type { Question } from '@aery/types';
import { SingleQuestionEditor } from './single-question-editor';
import { MultiQuestionEditor } from './multi-question-editor';
import { LikertQuestionEditor } from './likert-question-editor';
import { TextQuestionEditor } from './text-question-editor';
import { NumberQuestionEditor } from './number-question-editor';
import { BuildPreview } from '../ui/build-preview';
import { QuestionPrompt } from './question-prompt';
import { QuestionMediaManager } from './question-images-control';
import { QuestionTypeSelector } from './question-type-selector';
import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import SettingsSwitch from '@/components/common/settings-switch';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasLayout } from '../layout/canvas-layout';
import { SectionHeader } from '../ui/section-header';
import { Wrench } from 'lucide-react';
import { CanvasSection, CanvasSwitch } from '../ui/canvas-section';

function CommonHeader({ q, index }: { q: Question; index: number }) {
  return (
    <div className="space-y-4">
      <SectionHeader
        icon={Wrench}
        pillLabel="Build"
        title="Compose your question"
        subtitle="Set the prompt, answer type, and settings. Live preview updates on the right."
      />
      <div>
        <div className="text-muted-foreground mb-1 text-xs font-medium tracking-wide">{`Question ${index + 1}`}</div>
        <QuestionPrompt question={q} />
      </div>
    </div>
  );
}

export function AnswerSection({ q }: { q: Question }) {
  const setOptional = useQuizDraftStore(s => s.setOptional);
  return (
    <div className="space-y-8">
      <CanvasSection
        title="Question settings"
        subtitle="Choose the answer type and basic behaviors."
      >
        <div className="mb-2 flex items-center justify-between">
          <Label className="text-sm font-medium">Question type</Label>
          <QuestionTypeSelector question={q} />
        </div>
        <CanvasSwitch
          id={`optional-${q.id}`}
          label="Optional"
          description="Users can skip this question"
          checked={!q.required}
          onCheckedChange={checked => setOptional(q.id, checked)}
        />
        <EnableHintRow q={q} />
      </CanvasSection>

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
    </div>
  );
}

function EnableHintRow({ q }: { q: Question }) {
  const setHintText = useQuizDraftStore(s => s.setHintText);
  const enabled = typeof q.hintText !== 'undefined';
  return (
    <div className="space-y-3">
      <SettingsSwitch
        id={`enable-hint-${q.id}`}
        label="Provide a hint text"
        checked={enabled}
        onCheckedChange={checked =>
          setHintText(q.id, checked ? (q.hintText ?? '') : null)
        }
      />
      {enabled && (
        <div className="flex items-center justify-between">
          <Label htmlFor={`hint-text-${q.id}`} className="text-sm font-medium">
            Hint Text
          </Label>
          <Input
            id={`hint-text-${q.id}`}
            value={q.hintText ?? ''}
            onChange={e => setHintText(q.id, e.target.value)}
            placeholder="Provide a short hint for this question"
            className="w-64"
          />
        </div>
      )}
    </div>
  );
}

export function BuildCanvas({
  question,
  index,
}: {
  question: Question;
  index: number;
}) {
  const q = question;

  return (
    <CanvasLayout>
      <div className="flex h-full w-full gap-8">
        {/* Main Editor (Left) */}
        <div className="mx-auto h-full max-w-sm flex-1 md:max-w-2xl">
          {/* Common header now inside left editor */}
          <div className="space-y-8 pb-4">
            <CommonHeader q={q} index={index} />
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
        <div className="sticky top-0 h-[calc(100vh-12rem)] w-full max-w-[40%] flex-shrink-0 self-start border border-slate-200 bg-white shadow-sm lg:w-[480px] lg:max-w-none 2xl:w-[560px]">
          <BuildPreview question={q} index={index} />
        </div>
      </div>
    </CanvasLayout>
  );
}
