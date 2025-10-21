import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldTitle,
} from '@aery/ui/components/field';
import { RadioGroup, RadioGroupItem } from '@aery/ui/components/radio-group';
import { Textarea } from '@aery/ui/components/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@aery/ui/components/tooltip';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';

export const LeadScoringSettings = () => {
  const scoring = useQuizDraftStore(s => s.draft?.C?.leads?.scoring);
  const setLeadScoringMode = useQuizDraftStore(s => s.setLeadScoringMode);
  const setLeadScoringPrompt = useQuizDraftStore(s => s.setLeadScoringPrompt);

  const mode = scoring?.mode ?? 'smart';
  const customPrompt = scoring?.mode === 'custom' ? scoring.prompt : '';

  return (
    <div className="w-full">
      <FieldGroup>
        <FieldSet>
          <FieldLabel htmlFor="scoring-mode">Scoring Mode</FieldLabel>
          <RadioGroup
            value={mode}
            onValueChange={value => {
              if (value === 'smart' || value === 'custom') {
                setLeadScoringMode(value);
              }
            }}
            className="flex justify-between w-full"
          >
            <FieldLabel htmlFor="smart-r2h">
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldTitle className="font-semibold">Smart</FieldTitle>
                  <FieldDescription>
                    Aery will intelligently score your leads from 1 to 10
                  </FieldDescription>
                </FieldContent>
                <RadioGroupItem value="smart" id="smart-r2h" />
              </Field>
            </FieldLabel>
            <FieldLabel htmlFor="custom-z4k">
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldTitle className="font-semibold">Custom</FieldTitle>
                  <FieldDescription>Define custom scoring instructions.</FieldDescription>
                </FieldContent>
                <RadioGroupItem value="custom" id="custom-z4k" />
              </Field>
            </FieldLabel>
          </RadioGroup>
        </FieldSet>
      </FieldGroup>
      {mode === 'custom' && (
        <Field className="mt-8">
          <FieldContent>
            <FieldTitle>Custom Instructions</FieldTitle>
            <FieldDescription>
              Provide detailed instructions on how to score incoming leads based on their quiz
              answers.
            </FieldDescription>
          </FieldContent>
          <Textarea value={customPrompt} onChange={e => setLeadScoringPrompt(e.target.value)} />
          <Tooltip delayDuration={100}>
            <TooltipTrigger className="max-w-fit">
              <span className="text-xs underline underline-offset-3">What can Aery do?</span>
            </TooltipTrigger>
            <TooltipContent>
              <div className="max-w-md">
                There are roughly two things you can ask Aery to do:
                <ul className="list-disc list-inside">
                  <li>Fill out the 'lead score' in a particular way</li>
                  <li>Add custom data to the 'notes' field on each lead</li>
                </ul>
                The more detailed the instructions, the more accurate the scoring will be.
              </div>
            </TooltipContent>
          </Tooltip>
        </Field>
      )}
    </div>
  );
};
