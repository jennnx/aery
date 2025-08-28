import GridBackground from "@/components/canvas/grid-background";
import TopFloatingBar from "@/components/canvas/top-floating-bar";
import QuestionsPanel from "@/components/canvas/questions-panel";
import PreviewPanel from "@/components/canvas/preview-panel";
import DetailsPanel from "@/components/canvas/details-panel";

type Props = {
  onPublishClick?: () => void | Promise<void>;
  publishDisabled?: boolean;
};

export default function CanvasShell({
  onPublishClick,
  publishDisabled,
}: Props) {
  return (
    <main className="h-screen w-full bg-slate-50 relative overflow-hidden" role="main">
      <GridBackground />
      <TopFloatingBar
        onPublishClick={onPublishClick}
        publishDisabled={publishDisabled}
      />
      <div className="pt-20 pb-4 px-4 h-full flex gap-4">
        <QuestionsPanel />
        <PreviewPanel />
        <DetailsPanel />
      </div>
    </main>
  );
}
