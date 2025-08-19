import { useState } from "react";
import { Button } from "@aery/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@aery/ui/components/dialog";
import { Textarea } from "@aery/ui/components/textarea";

export function RegenerateDialog({
  onStartOver,
  onRegenerate,
}: {
  onStartOver: () => void;
  onRegenerate: (tweak?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"start_over" | "regenerate">("regenerate");
  const [tweak, setTweak] = useState("");

  return (
    <>
      <span className="text-xs text-gray-600">
        Looking for something else?{" "}
        <button
          type="button"
          className="underline text-xs text-gray-700 hover:text-gray-900 cursor-pointer"
          onClick={() => setOpen(true)}
        >
          Try again.
        </button>
      </span>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate again</DialogTitle>
            <DialogDescription>
              Start over or regenerate with tweaks.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Button
                variant={mode === "start_over" ? "default" : "outline"}
                size="sm"
                onClick={() => setMode("start_over")}
              >
                Start Over
              </Button>
              <Button
                variant={mode === "regenerate" ? "default" : "outline"}
                size="sm"
                onClick={() => setMode("regenerate")}
              >
                Regenerate with Tweaks
              </Button>
            </div>
            {mode === "regenerate" && (
              <div className="space-y-1">
                <div className="text-xs text-gray-600">
                  Add guidance. This will be appended to your previous
                  additional requests.
                </div>
                <Textarea
                  value={tweak}
                  onChange={e => setTweak(e.target.value)}
                  rows={4}
                  className="text-sm"
                  placeholder="e.g., Emphasize B2B channels and SaaS examples"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            {mode === "start_over" ? (
              <Button
                onClick={() => {
                  onStartOver();
                  setOpen(false);
                }}
              >
                Start Over
              </Button>
            ) : (
              <Button
                onClick={() => {
                  onRegenerate(tweak);
                  setOpen(false);
                }}
              >
                Regenerate
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
