import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@aery/ui/components/card";
import { Progress } from "@aery/ui/components/progress";
import { Skeleton } from "@aery/ui/components/skeleton";

export function IdeationPolling({
  step,
  progress,
}: {
  step: "routing" | "ideating" | null;
  progress: number;
}) {
  return (
    <div className="w-full max-w-xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Generating quiz ideas…</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Progress value={progress} />
            <div className="mt-2 text-xs text-gray-600">
              {step === "routing" &&
                "Selecting the most relevant research packs…"}
              {step === "ideating" && "Crafting tailored quiz concepts…"}
              {!step && "Starting…"}
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-xs text-gray-500">Live activity</div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-gray-400 animate-pulse" />
              <span className="text-xs text-gray-700">Gathering context</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-gray-400 animate-pulse" />
              <span className="text-xs text-gray-700">
                Ranking research packs
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-gray-400 animate-pulse" />
              <span className="text-xs text-gray-700">Composing concepts</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
