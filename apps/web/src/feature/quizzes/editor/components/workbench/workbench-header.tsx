import { CardTitle } from '@aery/ui/components/card';
import { Plus } from 'lucide-react';
import { Button } from '@aery/ui/components/button';
import { Item, ItemHeader, ItemActions } from '@aery/ui/components/item';
import { ChatHistory } from './chat-history';

// Placeholder; Once AI chat is implemented, title will be from the chat history
const getChatTitle = () => null;

export function WorkbenchHeader() {
  const chatTitle = getChatTitle() ?? 'New Chat';

  return (
    <Item variant="default" className="p-4">
      <ItemHeader className="items-center">
        <CardTitle className="font-medium">{chatTitle}</CardTitle>
        <ItemActions className="gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={() => console.log('New chat')}
            aria-label="New chat"
          >
            <Plus className="h-4 w-4" />
          </Button>
          <ChatHistory />
        </ItemActions>
      </ItemHeader>
    </Item>
  );
}
