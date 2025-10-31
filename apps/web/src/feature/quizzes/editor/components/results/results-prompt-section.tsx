import { api } from '@aery/backend/_generated/api';
import { DEFAULT_RESULTS_PROMPT, RESULT_PROMPT_MAX_LENGTH } from '@aery/types';
import { Button } from '@aery/ui/components/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@aery/ui/components/collapsible';
import { Label } from '@aery/ui/components/label';
import { Popover, PopoverContent, PopoverTrigger } from '@aery/ui/components/popover';
import { toast } from '@aery/ui/components/sonner';
import { Textarea } from '@aery/ui/components/textarea';
import { useAction } from 'convex/react';
import { ChevronDown, ChevronUp, Loader2, Wand2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasSection } from '../ui/canvas-section';
import ResultsPromptEditor from './results-prompt-editor';

export function ResultsPromptSection() {
  const quizId = useQuizDraftStore(s => s.quizId);
  const results = useQuizDraftStore(s => s.draft?.results);
  const prompt = results?.prompt ?? DEFAULT_RESULTS_PROMPT;
  const setPrompt = useQuizDraftStore(s => s.setResultsPrompt);
  const regenerateResultsPromptAction = useAction(api.quizzes.actions.regenerateResultsPrompt);
  const [isPromptOpen, setIsPromptOpen] = useState(false);
  const [isRegenerateOpen, setIsRegenerateOpen] = useState(false);
  const [regenerateInstructions, setRegenerateInstructions] = useState('');
  const [isRegeneratingPrompt, setIsRegeneratingPrompt] = useState(false);

  const charactersUsed = prompt.length;

  const handlePromptChange = useCallback(
    (value: string) => {
      if (isRegeneratingPrompt) return;
      setPrompt(value);
    },
    [isRegeneratingPrompt, setPrompt]
  );

  const handleRegeneratePrompt = useCallback(async () => {
    if (!quizId || isRegeneratingPrompt) return;

    setIsRegeneratingPrompt(true);
    setIsRegenerateOpen(false);

    if (typeof document !== 'undefined') {
      const activeElement = document.activeElement;
      if (activeElement instanceof HTMLElement) {
        activeElement.blur();
      }
    }

    try {
      const instructions = regenerateInstructions.trim();
      const promptResult = await regenerateResultsPromptAction({
        quizId,
        userRequests: instructions.length > 0 ? instructions : undefined,
      });

      if (typeof promptResult === 'string') {
        setPrompt(promptResult);
        setRegenerateInstructions('');
        toast.success('Runtime prompt regenerated');
      } else {
        toast.error('Failed to regenerate runtime prompt');
      }
    } catch (error) {
      console.error('Failed to regenerate runtime prompt:', error);
      toast.error('Failed to regenerate runtime prompt. Please try again.');
    } finally {
      setIsRegeneratingPrompt(false);
    }
  }, [
    quizId,
    isRegeneratingPrompt,
    regenerateInstructions,
    regenerateResultsPromptAction,
    setPrompt,
  ]);

  return (
    <CanvasSection
      title="Results Prompt (Advanced)"
      subtitle="The full prompt the runtime LLM will use to generate results"
    >
      <Collapsible open={isPromptOpen} onOpenChange={setIsPromptOpen}>
        <div className="flex items-center justify-start">
          <CollapsibleTrigger asChild={true}>
            <Button
              variant="ghost"
              size="sm"
              className="data-[state=open]:bg-accent data-[state=open]:text-accent-foreground"
            >
              <span className="inline-flex items-center gap-1.5">
                {isPromptOpen ? (
                  <ChevronUp className="h-4 w-4" aria-hidden={true} />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden={true} />
                )}
                {isPromptOpen ? 'Hide prompt editor' : 'Show prompt editor'}
              </span>
            </Button>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="space-y-3 pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span>
              {charactersUsed}/{RESULT_PROMPT_MAX_LENGTH} characters
            </span>
          </div>
          <div className="relative">
            <ResultsPromptEditor
              key={quizId}
              value={prompt}
              onChange={handlePromptChange}
              maxLength={RESULT_PROMPT_MAX_LENGTH}
              disabled={isRegeneratingPrompt}
            />
          </div>
          <div className="flex justify-end">
            <Popover open={isRegenerateOpen} onOpenChange={setIsRegenerateOpen}>
              <PopoverTrigger asChild={true}>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  disabled={isRegeneratingPrompt}
                >
                  <span className="inline-flex items-center gap-2">
                    {isRegeneratingPrompt ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Generating...</span>
                      </>
                    ) : (
                      <>
                        <span>Regenerate</span>
                        <div className="inline-flex items-center gap-1">
                          <Wand2 className="h-4 w-4" />
                          <span>1</span>
                        </div>
                      </>
                    )}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[26rem] p-4" side="top" align="end">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium">Regenerate Runtime Prompt</h3>
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="results-regenerate-instructions"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Additional Instructions (optional)
                    </Label>
                    <Textarea
                      id="results-regenerate-instructions"
                      rows={3}
                      className="resize-none"
                      value={regenerateInstructions}
                      onChange={event => setRegenerateInstructions(event.target.value)}
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      type="button"
                      onClick={handleRegeneratePrompt}
                      disabled={isRegeneratingPrompt}
                    >
                      {isRegeneratingPrompt ? (
                        <span className="inline-flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Generating...</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          <span>Generate</span>
                          <div className="inline-flex items-center gap-1">
                            <Wand2 className="h-4 w-4" />
                            <span>1</span>
                          </div>
                        </span>
                      )}
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </CanvasSection>
  );
}
