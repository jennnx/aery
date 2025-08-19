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
  onStartOver: () => void | Promise<void>;
  onRegenerate: (tweak?: string) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"start_over" | "regenerate">("regenerate");
  const [tweak, setTweak] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
                  onChange={(e) => setTweak(e.target.value)}
                  rows={4}
                  className="text-sm"
                  placeholder="e.g., Emphasize B2B channels and SaaS examples"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            {mode === "start_over" ? (
              <Button
                disabled={submitting}
                onClick={async () => {
                  try {
                    setSubmitting(true);
                    await Promise.resolve(onStartOver());
                    setOpen(false);
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                {submitting ? (
                  <>
                    <span
                      className="inline-block h-4 w-4 rounded-full border border-white/60 border-t-white animate-spin"
                      aria-hidden
                    />
                    Working…
                  </>
                ) : (
                  "Start Over"
                )}
              </Button>
            ) : (
              <Button
                disabled={submitting}
                onClick={async () => {
                  try {
                    setSubmitting(true);
                    await Promise.resolve(onRegenerate(tweak));
                    setOpen(false);
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                {submitting ? (
                  <>
                    <span
                      className="inline-block h-4 w-4 rounded-full border border-white/60 border-t-white animate-spin"
                      aria-hidden
                    />
                    Regenerating…
                  </>
                ) : (
                  "Regenerate"
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
