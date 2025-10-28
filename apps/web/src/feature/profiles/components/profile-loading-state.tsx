import {
  Card,
} from '@aery/ui/components/card';
import { Skeleton } from '@aery/ui/components/skeleton';

export function ProfileLoadingState() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-36" />
      <Card className="bg-background/60 border-border/60 border p-8 shadow-sm">
        <div className="flex items-center gap-6">
          <Skeleton className="h-16 w-16 rounded-full" />
          <div className="space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
      </Card>
      <Card className="bg-background/60 border-border/60 border p-8 shadow-sm">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="mt-4 h-20 w-full" />
      </Card>
    </div>
  );
}
