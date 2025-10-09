import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { Button } from '@aery/ui/components/button';
import { Popover, PopoverContent, PopoverTrigger } from '@aery/ui/components/popover';
import { cn } from '@aery/ui/lib/utils';
import { useQuery } from 'convex/react';
import { History, Plus } from 'lucide-react';
import { useState } from 'react';
import { useQuizId } from '../../hooks/use-quiz-id';
import { useWorkbenchStore } from '../../hooks/use-workbench-store';

export function ChatHistoryPopover() {
  const quizId = useQuizId();
  const { currentChatId, setChatId } = useWorkbenchStore();

  const chats = useQuery(api.quizzes.editor.queries.listChatsByQuizId, {
    quizId,
  });

  const [open, setOpen] = useState(false);

  const handleNewChat = () => {
    setChatId(null);
  };

  const handleSelectThread = (chatId: string) => {
    setChatId(chatId as Id<'quizEditChats'>);
    setOpen(false);
  };

  if (!quizId) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild={true}>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <History className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2" align="start">
        <div className="space-y-1">
          <div className="flex items-center justify-between px-2 py-1.5">
            <h4 className="text-sm font-medium">Chat History</h4>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={handleNewChat}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="max-h-[300px] space-y-0.5 overflow-y-auto">
            {chats && chats.length === 0 && (
              <p className="text-muted-foreground px-2 py-4 text-center text-xs">
                No chat history yet
              </p>
            )}
            {chats?.map(chat => (
              <button
                key={chat._id}
                type="button"
                onClick={() => handleSelectThread(chat._id)}
                className={cn(
                  'hover:bg-accent w-full rounded-sm px-2 py-1.5 text-left text-xs transition-colors',
                  currentChatId === chat._id && 'bg-accent'
                )}
              >
                <div className="truncate font-medium">{chat.title}</div>
                <div className="text-muted-foreground text-[10px]">
                  {new Date(chat._creationTime).toLocaleDateString()}
                </div>
              </button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
