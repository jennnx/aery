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
import { Button } from '@aery/ui/components/button';
import { Response } from '@aery/ui/components/ai-elements/response';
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
      <Card className="bg-background/60 border-border/60 border shadow-sm">
        <CardHeader className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle>Full Research</CardTitle>
            <CardDescription>Structured notes from Aery's agents</CardDescription>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {isEditing ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onCancel}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={onSave}
                  disabled={isSaving || !isChanged}
                >
                  {isSaving ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                  Save
                </Button>
              </>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={onStartEditing}
                aria-label="Edit business research"
              >
                <Pencil className="size-4" />
              </Button>
            )}
            <CollapsibleTrigger asChild={true}>
              <Button
                variant="ghost"
                className="gap-2 text-sm"
                aria-expanded={isOpen}
                disabled={isEditing}
              >
                {isOpen ? 'Hide details' : 'View details'}
                <ChevronDown
                  className={cn('size-4 transition-transform', isOpen && 'rotate-180')}
                />
              </Button>
            </CollapsibleTrigger>
          </div>
        </CardHeader>
        <CollapsibleContent>
          <CardContent className="pt-0">
            {isEditing ? (
              <div className="border-border/60 bg-muted/30 text-foreground rounded-2xl border p-4">
                <MarkdownEditor
                  value={researchDraft}
                  onChange={onResearchDraftChange}
                  namespace="BusinessResearchEditor"
                  ariaLabel="Business research"
                  contentClassName="min-h-[280px]"
                  className="border-none bg-transparent shadow-none"
                  placeholder={
                    <div className="pointer-events-none px-4 py-3 text-sm text-slate-400 select-none">
                      Capture the highlights, structure with headings, and use lists for
                      clarity.
                    </div>
                  }
                />
              </div>
            ) : research ? (
              <div className="border-border/60 bg-muted/30 text-foreground rounded-2xl border p-6 text-sm leading-6 break-words whitespace-pre-wrap">
                <Response>{research}</Response>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                Once Aery's agents finish researching, the full transcript will be available
                here.
              </p>
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
