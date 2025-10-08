import { Tabs, TabsList, TabsTrigger } from '@aery/ui/components/tabs';
import { useEffect } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import { useEffect } from 'react';
import {
  useContextScope,
  type ContextScope,
} from '@/feature/quizzes/editor/hooks/use-context-scope';

export function ContextChooser() {
  const activeTab = useEditorStore(s => s.activeTab);
  const selectedQuestionId = useEditorStore(s => s.selectedQuestionId);
  const selectedWelcome = useEditorStore(s => s.selectedWelcome);
  const contextScope = useContextScope(s => s.contextScope);
  const setContextScope = useContextScope(s => s.setContextScope);

  const getLabels = (): {
    current: string;
    entire: string;
    currentDisabled: boolean;
  } => {
    switch (activeTab) {
      case 'build':
      case 'design':
        if (selectedWelcome) {
          return {
            current: 'Welcome Screen',
            entire: 'Entire Quiz',
            currentDisabled: false,
          };
        }
        return {
          current: 'Current Question',
          entire: 'Entire Quiz',
          currentDisabled: !selectedQuestionId,
        };
      case 'results':
        return {
          current: 'Results',
          entire: 'Entire Quiz',
          currentDisabled: false,
        };
      case 'leads':
        return {
          current: 'Leads',
          entire: 'Entire Quiz',
          currentDisabled: false,
        };
      default:
        return {
          current: 'Current',
          entire: 'Entire Quiz',
          currentDisabled: true,
        };
    }
  };

  const { current, entire, currentDisabled } = getLabels();

  useEffect(() => {
    if (currentDisabled && contextScope === 'current') {
      setContextScope('entire');
    }
  }, [currentDisabled, contextScope, setContextScope]);

  return (
    <TooltipProvider>
      <div className="w-full px-4 pb-4">
        <div className="mb-2 flex items-center gap-2">
          <Tooltip delayDuration={0.3}>
            <TooltipTrigger asChild>
              <span className="text-muted-foreground text-sm font-medium">
                Context Selection
              </span>
            </TooltipTrigger>
            <TooltipContent className="bg-popover text-popover-foreground w-80 border p-4 shadow-md">
              <div className="space-y-2">
                <h4 className="font-medium">Context Selection</h4>
                <p className="text-muted-foreground text-sm">
                  Choose how much context to provide to the AI assistant. More
                  precise context selection gives faster, cheaper, and more
                  accurate results, while passing in the entire quiz allows for
                  broader and more flexible edits.
                </p>
              </div>
            </TooltipContent>
          </Tooltip>
        </div>
        <Tabs
          value={contextScope}
          onValueChange={v => setContextScope(v as ContextScope)}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="current" disabled={currentDisabled}>
              {current}
            </TabsTrigger>
            <TabsTrigger value="entire">{entire}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    </TooltipProvider>
  );
}
