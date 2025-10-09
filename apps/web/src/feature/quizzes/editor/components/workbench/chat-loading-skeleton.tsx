import { Conversation } from '@aery/ui/components/ai-elements/conversation.tsx';
import { Skeleton } from '@aery/ui/components/skeleton.tsx';

export function ChatLoadingSkeleton() {
  return (
    <Conversation>
      <div className="space-y-4 p-4">
        <div className="flex items-start space-x-3">
          <Skeleton className="h-8 w-8 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <div className="flex items-start justify-end space-x-3">
          <div className="flex-1 space-y-2 text-right">
            <Skeleton className="ml-auto h-4 w-2/3" />
            <Skeleton className="ml-auto h-4 w-1/3" />
          </div>
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
        <div className="flex items-start space-x-3">
          <Skeleton className="h-8 w-8 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
          </div>
        </div>
      </div>
    </Conversation>
  );
}
