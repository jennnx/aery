import { Card } from "@aery/ui/components/card";
import { Button } from "@aery/ui/components/button";
import { Tabs, TabsList, TabsTrigger } from "@aery/ui/components/tabs";
import { Avatar, AvatarFallback } from "@aery/ui/components/avatar";
import { Sparkles, Eye, Upload, ChevronRight } from "lucide-react";
import { useCanvasStore } from "@/hooks/use-canvas-store";
import SaveStatus from "@/components/canvas/save-status";

type Props = {
  onPublishClick?: () => void | Promise<void>;
  publishDisabled?: boolean;
};

export default function TopFloatingBar({
  onPublishClick,
  publishDisabled,
}: Props) {
  const activeTab = useCanvasStore((s) => s.activeTab);
  const setActiveTab = useCanvasStore((s) => s.setActiveTab);

  return (
    <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between">
      <Card className="px-4 py-2 shadow-lg border-0 bg-white/95 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-semibold text-sm">A</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-sm text-gray-600 hover:text-gray-900 p-0 h-auto"
            >
              Acme Corp
            </Button>
            <ChevronRight className="h-3 w-3 text-gray-400" />
            <span className="text-[12px] no-underline">
              Lead Generation Quiz
            </span>
          </div>
          <div className="flex items-center gap-2 ml-2">
            <SaveStatus />
          </div>
        </div>
      </Card>

      <Card className="shadow-lg border-0 bg-white/95 backdrop-blur">
        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            if (
              v === "build" ||
              v === "logic" ||
              v === "leads" ||
              v === "settings"
            ) {
              setActiveTab(v);
            }
          }}
          className="p-1"
        >
          <TabsList className="grid w-full grid-cols-4 bg-transparent">
            <TabsTrigger
              value="build"
              className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              Build
            </TabsTrigger>
            <TabsTrigger
              value="logic"
              className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              Logic
            </TabsTrigger>
            <TabsTrigger
              value="leads"
              className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              Leads
            </TabsTrigger>
            <TabsTrigger
              value="settings"
              className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              Settings
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </Card>

      <Card className="px-4 py-2 shadow-lg border-0 bg-white/95 backdrop-blur">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="gap-2">
            <Sparkles className="h-4 w-4" />
            AI Chat
          </Button>
          <Button variant="ghost" size="sm" aria-label="Preview">
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={onPublishClick}
            disabled={publishDisabled}
          >
            <Upload className="h-4 w-4" />
            Publish
          </Button>
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-primary-foreground">
              JD
            </AvatarFallback>
          </Avatar>
        </div>
      </Card>
    </div>
  );
}
