import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@aery/ui/components/alert-dialog';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { QuizType } from '@aery/types';

export default function ConfirmQuizTypeDialog({
  open,
  onOpenChange,
  pendingType,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  pendingType: QuizType | null;
}) {
  const setQuizType = useQuizDraftStore(s => s.setQuizType);
  const resetLogic = useQuizDraftStore(s => s.resetLogicForQuizType);

  const onConfirm = () => {
    if (!pendingType) return;
    setQuizType(pendingType);
    resetLogic(pendingType);
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Change quiz type?</AlertDialogTitle>
          <AlertDialogDescription>
            Changing the quiz type will reset logic settings specific to the
            current type. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={!pendingType}>
            Confirm
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
