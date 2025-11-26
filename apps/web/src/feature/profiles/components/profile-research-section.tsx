import { Response } from '@aery/ui/components/ai-elements/response';
import { Button } from '@aery/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@aery/ui/components/collapsible';
import { cn } from '@aery/ui/lib/utils';
import { ChevronDown, Loader2, Pencil } from 'lucide-react';
import { MarkdownEditor } from '@/feature/quizzes/editor/components/ui/markdown-editor';

interface ProfileResearchSectionProps {
  research: string | undefined;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  isEditing: boolean;
  researchDraft: string;
  onResearchDraftChange: (value: string) => void;
  isSaving: boolean;
  isChanged: boolean;
  onStartEditing: () => void;
  onCancel: () => void;
  onSave: () => void;
}

export function ProfileResearchSection({
  research,
  isOpen,
  onOpenChange,
  isEditing,
  researchDraft,
  onResearchDraftChange,
  isSaving,
  isChanged,
  onStartEditing,
  onCancel,
  onSave,
}: ProfileResearchSectionProps) {
  return (
    <Collapsible open={isOpen} onOpenChange={onOpenChange} className="w-full">
      <Card className="bg-card/50 border-border/40 border shadow-sm transition-all duration-200">
        <CardHeader className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold">Full Research</CardTitle>
            <CardDescription>Structured notes and insights gathered by Aery.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {isEditing ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onCancel}
                  disabled={isSaving}
                  className="h-8 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={onSave}
                  disabled={isSaving || !isChanged}
                  className="h-8 text-xs"
                >
                  {isSaving ? <Loader2 className="mr-2 size-3 animate-spin" /> : null}
                  Save
                </Button>
              </>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={onStartEditing}
                aria-label="Edit business research"
              >
                <Pencil className="size-3.5 text-muted-foreground" />
              </Button>
            )}
            <CollapsibleTrigger asChild={true}>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 gap-2 text-xs text-muted-foreground hover:text-foreground"
                aria-expanded={isOpen}
                disabled={isEditing}
              >
                {isOpen ? 'Hide' : 'Show'}
                <ChevronDown
                  className={cn(
                    'size-3.5 transition-transform duration-200',
                    isOpen && 'rotate-180'
                  )}
                />
              </Button>
            </CollapsibleTrigger>
          </div>
        </CardHeader>
        <CollapsibleContent className="animate-accordion-down overflow-hidden data-[state=closed]:animate-accordion-up">
          <CardContent className="pt-0 pb-6">
            {isEditing ? (
              <div className="border-border/60 bg-background/50 text-foreground rounded-xl border p-1">
                <MarkdownEditor
                  value={researchDraft}
                  onChange={onResearchDraftChange}
                  namespace="BusinessResearchEditor"
                  ariaLabel="Business research"
                  contentClassName="min-h-[400px] px-4 py-3"
                  className="border-none bg-transparent shadow-none"
                  placeholder={
                    <div className="pointer-events-none px-4 py-3 text-sm text-muted-foreground/50 select-none">
                      Capture the highlights, structure with headings, and use lists for clarity.
                    </div>
                  }
                />
              </div>
            ) : research ? (
              <div className="border-border/40 bg-muted/10 text-foreground rounded-xl border p-6 text-sm leading-7 break-words whitespace-pre-wrap">
                <Response>{research}</Response>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center border-border/40 bg-muted/10 border border-dashed rounded-xl">
                <div className="bg-muted/20 p-3 rounded-full mb-3">
                  <Loader2 className="size-5 text-muted-foreground/50 animate-spin" />
                </div>
                <p className="text-muted-foreground text-sm">
                  Aery is currently gathering research for this profile.
                </p>
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
