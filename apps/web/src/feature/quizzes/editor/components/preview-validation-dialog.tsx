import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@aery/ui/components/alert-dialog';
import { ScrollArea } from '@aery/ui/components/scroll-area';
import { formatValidationError } from '@/lib/format-validation-error';

type PreviewValidationDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  errors: Array<string>;
};

export function PreviewValidationDialog({
  open,
  onOpenChange,
  errors,
}: PreviewValidationDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Can't preview yet</AlertDialogTitle>
          <AlertDialogDescription>
            Fix these issues first to see a preview of your quiz:
          </AlertDialogDescription>
        </AlertDialogHeader>

        <ScrollArea className="max-h-[300px]">
          <ul className="space-y-2">
            {errors.map(error => (
              <li key={error} className="text-sm text-slate-700">
                <span className="text-destructive mr-2">•</span>
                {formatValidationError(error)}
              </li>
            ))}
          </ul>
        </ScrollArea>

        <AlertDialogFooter>
          <AlertDialogAction onClick={() => onOpenChange(false)}>Got it</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
