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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { useAction } from 'convex/react';
import { ChevronDown, ChevronUp, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { computeHash } from '@/feature/quizzes/editor/lib/compute-hash';
import { CanvasLayout } from '../layout/canvas-layout';
import { CanvasSection } from '../ui/canvas-section';
import { SectionHeader } from '../ui/section-header';
import ResultsPromptEditor from './results-prompt-editor';
import ResultsSettings from './results-settings';

export default function ResultsCanvas() {
  const results = useQuizDraftStore(s => s.draft?.results);
  const quizId = useQuizDraftStore(s => s.quizId);
  const prompt = results?.prompt ?? DEFAULT_RESULTS_PROMPT;
  const summary = results?.summary;
  const storedHash = results?.hashForSummary;
  const setPrompt = useQuizDraftStore(s => s.setResultsPrompt);
  const setResultsSummary = useQuizDraftStore(s => s.setResultsSummary);

  const generateResultsSummaryAction = useAction(api.quizzes.actions.generateResultsSummary);
  const regenerateResultsPromptAction = useAction(api.quizzes.actions.regenerateResultsPrompt);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPromptOpen, setIsPromptOpen] = useState(false);
  const [currentHash, setCurrentHash] = useState<string | null>(null);
  const [isRegenerateOpen, setIsRegenerateOpen] = useState(false);
  const [regenerateInstructions, setRegenerateInstructions] = useState('');
  const [isRegeneratingPrompt, setIsRegeneratingPrompt] = useState(false);

  const charactersUsed = useMemo(() => prompt.length, [prompt]);
  const hasSummary = Boolean(summary);

  // Compute hash of current prompt on load and when prompt changes
  useEffect(() => {
    let cancelled = false;

    const computeCurrentHash = async () => {
      if (!prompt) {
        setCurrentHash(null);
        return;
      }

      try {
        const hash = await computeHash(prompt);
        if (!cancelled) {
          setCurrentHash(hash);
        }
      } catch (error) {
        console.error('Failed to compute hash:', error);
        if (!cancelled) {
          setCurrentHash(null);
        }
      }
    };

    computeCurrentHash();

    return () => {
      cancelled = true;
    };
  }, [prompt]);

  // Determine if summary is up-to-date
  const isUpToDate = useMemo(() => {
    return Boolean(hasSummary && currentHash && storedHash && currentHash === storedHash);
  }, [hasSummary, currentHash, storedHash]);

  const handleGenerateSummary = useCallback(async () => {
    if (!quizId || isGenerating) return;

    setIsGenerating(true);
    try {
      const result = await generateResultsSummaryAction({ quizId });

      if (result.ok) {
        setResultsSummary(result.summary, result.hash);
        toast.success('Summary generated successfully');
      } else {
        if (result.code === 'NOT_FOUND') {
          toast.error('Quiz not found');
        } else if (result.code === 'EMPTY_PROMPT') {
          toast.error('Results prompt is empty');
        } else {
          toast.error(result.message ?? 'Failed to generate summary');
        }
      }
    } catch (error) {
      console.error('Failed to generate summary:', error);
      toast.error('Failed to generate summary. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  }, [quizId, isGenerating, generateResultsSummaryAction, setResultsSummary]);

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
    <CanvasLayout className="max-w-3xl">
      <section
        className="flex h-full w-full flex-col gap-4 @xl:gap-6 @3xl:gap-8"
        aria-label="Results prompt editor"
      >
        <SectionHeader
          icon={Sparkles}
          pillLabel="Results"
          title="Tell Aery how to write your personalized results"
          subtitle={
            "The runtime will send this prompt, along with the respondent's answers and your quiz context, to the LLM. Adjust the guidance below to fine-tune the experience."
          }
        />

        <CanvasSection
          title="Summary"
          subtitle={
            !hasSummary
              ? 'Click generate to get a human-readable summary of your results prompt.'
              : undefined
          }
          actions={
            <div className="flex items-center gap-2">
              <TooltipProvider delayDuration={0}>
                <Tooltip>
                  <TooltipTrigger asChild={true}>
                    <div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleGenerateSummary}
                        disabled={isGenerating || isUpToDate}
                      >
                        <span className="inline-flex items-center justify-center gap-2">
                          <span>
                            {isGenerating
                              ? 'Generating...'
                              : hasSummary
                                ? 'Regenerate'
                                : 'Generate'}
                          </span>
                          <div className="inline-flex items-center gap-1">
                            <Wand2 className="h-4 w-4" />
                            <span>0</span>
                          </div>
                        </span>
                      </Button>
                    </div>
                  </TooltipTrigger>
                  {isUpToDate && (
                    <TooltipContent>
                      <p>The summary is already up to date!</p>
                    </TooltipContent>
                  )}
                </Tooltip>
              </TooltipProvider>
            </div>
          }
        >
          {hasSummary && summary ? <p className="text-sm">{summary}</p> : null}
        </CanvasSection>

        <ResultsSettings />

        <CanvasSection
          title="Documents"
          subtitle="Upload context documents to help the AI generate more informed and personalized results at runtime."
        >
          {/* Documents section content will go here */}
        </CanvasSection>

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
      </section>
    </CanvasLayout>
  );
}
