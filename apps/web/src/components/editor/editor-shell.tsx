import GridBackground from '@/components/editor/grid-background';
import TopFloatingBar from '@/components/editor/top-floating-bar';
import QuestionsPanel from '@/components/editor/questions-panel';
import Canvas from '@/components/editor/canvas';
import { useEditorStore } from '@/hooks/use-editor-store';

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
  return (
    <main className="relative h-screen w-full overflow-hidden bg-slate-50">
      <GridBackground />
      <TopFloatingBar
        onPublishClick={onPublishClick}
        publishDisabled={publishDisabled}
        isPublished={isPublished}
      />
      <div className="flex h-full w-full gap-4 px-4 pt-20 pb-4">
        {activeTab === 'leads' ? null : <QuestionsPanel />}
        <Canvas />
      </div>
    </main>
  );
}
