import { useEffect } from 'react';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import GridBackground from '../ui/grid-background';
import { WorkbenchPanel } from '../workbench';
import Canvas from './canvas';
import QuestionsPanel from './questions-panel/questions-panel';
import TopFloatingBar from './top-floating-bar';

type Props = {
  onPublishClick?: () => void | Promise<void>;
  publishDisabled?: boolean;
  isPublished?: boolean;
};

export default function EditorShell({
  onPublishClick,
  publishDisabled,
  isPublished,
}: Props) {
  const activeTab = useEditorStore(s => s.activeTab);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.metaKey && e.key === '/') {
        e.preventDefault();
        useEditorStore.getState().toggleWorkbench();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <main className="relative h-screen w-full overflow-hidden bg-slate-50">
      <GridBackground />
      <TopFloatingBar
        onPublishClick={onPublishClick}
        publishDisabled={publishDisabled}
        isPublished={isPublished}
      />
      <div className="flex h-full w-full gap-4 overflow-hidden px-4 pt-20 pb-4">
        {activeTab === 'leads' ? null : <QuestionsPanel />}
        <div className="flex min-h-0 flex-1">
          <Canvas />
          {useEditorStore(s => s.isWorkbenchOpen) && <WorkbenchPanel />}
        </div>
      </div>
    </main>
  );
}
