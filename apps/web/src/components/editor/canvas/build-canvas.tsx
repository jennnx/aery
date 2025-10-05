import type { Question } from '@aery/types';
import { SingleQuestionEditor } from './editor-types/single-question-editor';
import { MultiQuestionEditor } from './editor-types/multi-question-editor';
import { LikertQuestionEditor } from './editor-types/likert-question-editor';
import { TextQuestionEditor } from './editor-types/text-question-editor';
import { NumberQuestionEditor } from './editor-types/number-question-editor';
import { BuildPreview } from './build-preview';
import { QuestionPrompt } from './question-prompt';
import { QuestionMediaManager } from './question-images-control';
import { QuestionTypeSelector } from '@/components/editor/question-type-selector';
import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import SettingsSwitch from '@/components/common/settings-switch';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { CanvasLayout } from './canvas-layout';
import { SectionHeader } from './section-header';
import { Wrench } from 'lucide-react';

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
      {/* Question Settings */}
      <section
        aria-labelledby="question-settings-heading"
        className="space-y-4"
      >
        <h3 id="question-settings-heading" className="text-base font-semibold">
          Question Settings
        </h3>
        <div className="space-y-3">
          {/* Question Type row */}
          <div className="mb-4 flex items-center justify-between">
            <Label className="text-sm font-medium">Question Type</Label>
            <QuestionTypeSelector question={q} />
          </div>

          {/* Optional (skip) row */}
          <SettingsSwitch
            id={`optional-${q.id}`}
            label="Optional"
            title="Users can skip this question"
            checked={!q.required}
            onCheckedChange={checked => setOptional(q.id, checked)}
          />

          {/* Enable Hint row */}
          <EnableHintRow q={q} />
        </div>
      </section>

      {/* Answer Settings */}
      <section aria-labelledby="answer-settings-heading" className="space-y-4">
        <h3 id="answer-settings-heading" className="text-base font-semibold">
          Configure Answer
        </h3>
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
      </section>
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
      <div className="flex h-full w-full gap-6">
        {/* Main Editor (Left) */}
        <div className="mx-auto h-full max-w-sm flex-1 overflow-auto md:max-w-2xl">
          {/* Common header now inside left editor */}
          <div className="pb-4">
            <CommonHeader q={q} index={index} />
            <QuestionMediaManager question={q} />
            <AnswerSection q={q} />
          </div>
        </div>
        {/* Preview (Right) */}
        <div className="h-full w-full max-w-[40%] flex-shrink-0 rounded-xl border border-slate-200 bg-white shadow-sm lg:w-[480px] lg:max-w-none 2xl:w-[560px]">
          <BuildPreview question={q} index={index} />
        </div>
      </div>
    </CanvasLayout>
  );
}
