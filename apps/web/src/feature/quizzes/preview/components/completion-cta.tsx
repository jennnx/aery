import { Alert, AlertDescription } from '@aery/ui/components/alert';
import { Button } from '@aery/ui/components/button';
import { ArrowRight, Info } from 'lucide-react';

type PreviewUsageStatus = {
  message: string;
  canGenerate: boolean;
};

type CompletionCtaProps = {
  previewUsageStatus: PreviewUsageStatus | undefined;
  onShowComplete: () => void;
};

export function CompletionCta({ previewUsageStatus, onShowComplete }: CompletionCtaProps) {
  if (!previewUsageStatus) return null;

  return (
    <div className="space-y-3 px-1 py-2 sm:px-2">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>{previewUsageStatus.message}</AlertDescription>
      </Alert>
      {previewUsageStatus.canGenerate && (
        <Button onClick={onShowComplete} className="w-full" size="lg">
          See results
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
