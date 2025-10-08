import { Button } from '@aery/ui/components/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@aery/ui/components/popover';
import { History } from 'lucide-react';

export function ChatHistory() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          aria-label="Chat history"
        >
          <History className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-2" side="bottom" align="end">
        <div className="text-muted-foreground text-sm">
          Chat history coming soon.
        </div>
        {/* History list will go here */}
      </PopoverContent>
    </Popover>
  );
}
