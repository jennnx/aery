import { api } from '@aery/backend/_generated/api';
import { Button } from '@aery/ui/components/button.tsx';
import { CardTitle } from '@aery/ui/components/card.tsx';
import { Item, ItemActions, ItemHeader } from '@aery/ui/components/item.tsx';
import { Skeleton } from '@aery/ui/components/skeleton.tsx';
import { useQuery } from 'convex/react';
import { Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { useWorkbenchStore } from '../../hooks/use-workbench-store';
import { ChatHistoryPopover } from './chat-history-popover.tsx';

export function WorkbenchHeader() {
  const { currentChatId, setChatId } = useWorkbenchStore();
  const info = useQuery(
    api.quizzes.editor.queries.getChatInfo,
    currentChatId
      ? {
          chatId: currentChatId,
        }
      : 'skip'
  );

  const handleNewChat = () => {
    setChatId(null);
  };

  return (
    <Item variant="default" className="p-4">
      <ItemHeader className="items-center">
        <CardTitle className="font-semibold">
          {info === undefined && currentChatId ? (
            <Skeleton className="h-6 w-32" />
          ) : (
            <motion.span
              key={info?.title ?? 'New chat'}
              initial={false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              {info?.title ?? 'New chat'}
            </motion.span>
          )}
        </CardTitle>
        <ItemActions className="gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={handleNewChat}
            aria-label="New chat"
          >
            <Plus className="h-4 w-4" />
          </Button>
          <ChatHistoryPopover />
        </ItemActions>
      </ItemHeader>
    </Item>
  );
}
