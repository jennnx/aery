import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@aery/ui/components/dialog';
import { Item, ItemContent, ItemDescription, ItemTitle } from '@aery/ui/components/item';
import ReactMarkdown from 'react-markdown';
import { formatSubmissionDisplay } from '../lib/format-submission-display';

type SubmissionPreviewDialogProps = {
  submissionData: string | null;
  leadScore: number | null;
  notes: string | null;
};

export function SubmissionPreviewDialog({
  submissionData,
  leadScore,
  notes,
}: SubmissionPreviewDialogProps) {
  const submissionDisplay = formatSubmissionDisplay(submissionData);

  if (!submissionData || !submissionDisplay) return null;

  return (
    <Dialog>
      <DialogTrigger>
        <Item
          className="absolute z-50 block bottom-4 right-8 cursor-pointer hover:bg-primary/10"
          variant={'outline'}
        >
          <ItemContent>
            <ItemTitle className="text-xs text-muted-foreground">Preview Only</ItemTitle>
            <ItemDescription>See sample submission</ItemDescription>
          </ItemContent>
        </Item>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submission Preview</DialogTitle>
        </DialogHeader>
        <div className="mt-4 space-y-6">
          {/* Lead Score Section */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Lead Score</h3>
            <div className="rounded-md border border-border bg-muted/50 px-4 py-2">
              <span className="text-lg font-medium">{leadScore ?? 'N/A'}</span>
            </div>
          </div>

          {/* Notes Section */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Notes</h3>
            <div className="rounded-md border border-border bg-muted/50 px-4 py-2">
              <p className="text-sm text-foreground/80">{notes || 'No notes'}</p>
            </div>
          </div>

          {/* Submission Data */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Submission Data</h3>
            <div className="prose w-full max-w-none">
              <ReactMarkdown>{`\`\`\`json\n${submissionDisplay}\n\`\`\``}</ReactMarkdown>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
