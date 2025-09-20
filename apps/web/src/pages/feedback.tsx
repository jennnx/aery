import { UniversalMainPadding } from '@/components/common/universal-main-padding';

export default function FeedbackPage() {
  return (
    <UniversalMainPadding>
      <div>
        <h1 className="text-xl font-semibold">Feedback</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Tell us what would make Aery better.
        </p>
      </div>
    </UniversalMainPadding>
  );
}
