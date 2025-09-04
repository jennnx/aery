import { useCallback, useMemo } from 'react';
import type { QuizDraftPayload, QuizType } from '@aery/types';
import { Button } from '@aery/ui/components/button';
import { Card } from '@aery/ui/components/card';
import { toast } from '@aery/ui/components/sonner';
import { generateSampleQuestions } from '../data/sample-questions';

type DraftHelpersProps = {
  state: QuizDraftPayload | null;
  setState: (patch: Partial<QuizDraftPayload>) => void;
  disabled?: boolean;
  publishedBy: string | null;
  dirty: boolean;
  status: string;
  lastSavedAt?: number;
};

export default function DraftHelpers({
  state,
  setState,
  disabled,
  dirty,
  status,
  lastSavedAt,
}: DraftHelpersProps) {
  const onAutofillMinimal = useCallback(async () => {
    const quizType: QuizType = 'product-plan-matcher';
    setState({
      Q: generateSampleQuestions(),
      L: { quizType },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome!', bodyMarkdown: "Let's get started." },
      },
    });
  }, [setState]);

  const draftJson = useMemo(() => {
    try {
      return JSON.stringify(state ?? {}, null, 2);
    } catch {
      return '{}';
    }
  }, [state]);

  // local snapshot panel removed (server-only autosave)

  return (
    <div className="border-border/60 mb-4 rounded-md border p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Temporary: Draft helpers</h2>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={onAutofillMinimal}
            disabled={disabled}
          >
            Autofill minimal draft
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              void navigator.clipboard.writeText(draftJson);
              toast.success('Draft JSON copied');
            }}
          >
            Copy JSON
          </Button>
        </div>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Card className="p-3">
          <div className="text-muted-foreground mb-2 text-xs">Draft state</div>
          <div className="space-y-1 text-sm">
            <div>
              <span className="font-medium">Status:</span> {status}
            </div>
            <div>
              <span className="font-medium">Dirty:</span>{' '}
              {dirty ? 'true' : 'false'}
            </div>
            <div>
              <span className="font-medium">Last saved:</span>{' '}
              {lastSavedAt ? new Date(lastSavedAt).toLocaleString() : '—'}
            </div>
          </div>
        </Card>
        {/* Local snapshot panel removed (server is source of truth) */}
      </div>
      <div className="mt-3">
        <pre className="max-h-96 overflow-auto text-xs break-words whitespace-pre-wrap">
          {draftJson}
        </pre>
      </div>
    </div>
  );
}
