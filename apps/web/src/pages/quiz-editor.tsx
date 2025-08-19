import { useCallback, useMemo, useRef, useState } from "react";
import { useParams } from "react-router";
import { useMutation } from "convex/react";
import { api } from "@aery/backend/_generated/api";
import type { Id } from "@aery/backend/_generated/dataModel";
import { Button } from "@aery/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@aery/ui/components/tooltip";
import { Badge } from "@aery/ui/components/badge";
import { Separator } from "@aery/ui/components/separator";
import ValidationErrors from "@/components/ValidationErrors";
import PublishSuccessModal from "@/components/PublishSuccessModal";
import { toast } from "@aery/ui/components/sonner";
import { useQuizDraft } from "@/hooks/use-quiz-draft";
import type { PublishRes } from "@/types/publish";

export default function QuizEditorPage() {
  const params = useParams<Record<"id", string | undefined>>();
  const id = params.id;
  if (!id) {
    throw new Error("Missing quiz id in route");
  }
  const quizId = id as Id<"quizzes">;

  const {
    status,
    error,
    lastSavedAt,
    lastSavedAtRef,
    forceSave,
    resetToServer,
  } = useQuizDraft(quizId);

  const publishDraft = useMutation(api.quizzes.mutations.publishDraft);

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[] | null>(null);
  const [stale, setStale] = useState(false);
  const [success, setSuccess] = useState<{
    version: number;
    releaseId: string;
  } | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);

  const errorsRef = useRef<HTMLDivElement | null>(null);

  const disabled = submitting || status === "saving";

  const statusLabel = useMemo(() => {
    switch (status) {
      case "saving":
        return "Saving…";
      case "saved":
        return "Saved";
      case "error":
        return error ? `Error: ${error}` : "Error";
      default:
        return "";
    }
  }, [status, error]);

  const previewUrl = useMemo(() => {
    // Placeholder preview strategy; can switch to slug-based later
    return `/preview/${id}`;
  }, [id]);

  const onReloadDraft = useCallback(async () => {
    await resetToServer();
    setStale(false);
    toast.success("Draft reloaded");
  }, [resetToServer]);

  const onPublishClick = useCallback(async () => {
    if (status === "saving") {
      toast.info("Finish saving before publishing");
      return;
    }
    setSubmitting(true);
    setErrors(null);
    setStale(false);
    try {
      const saved = await forceSave();
      if (!saved) {
        toast.error("Couldn't save your changes");
        setSubmitting(false);
        return;
      }
      const res = (await publishDraft({
        quizId,
        expectedUpdatedAt: lastSavedAtRef.current,
      })) as PublishRes;

      if (res.ok) {
        setSuccess({ version: res.version, releaseId: res.releaseId });
        setSuccessOpen(true);
        toast.success(`Published v${res.version}`);
      } else {
        switch (res.code) {
          case "VALIDATION_ERROR":
            setErrors(res.errors ?? ["Unknown validation error"]);
            // Scroll into view for visibility
            if (errorsRef.current)
              errorsRef.current.scrollIntoView({ behavior: "smooth" });
            break;
          case "NO_CHANGES":
            toast.info("No changes since last release");
            break;
          case "STALE_DRAFT":
            setStale(true);
            toast.warning("Draft is stale—reload to continue");
            break;
          default:
            toast.error(res.message ?? res.code ?? "Publish failed");
            break;
        }
      }
    } finally {
      setSubmitting(false);
    }
  }, [status, forceSave, publishDraft, quizId, lastSavedAtRef]);

  return (
    <div className="min-h-screen p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold">Editor</h1>
          {statusLabel ? (
            <Badge variant="secondary">{statusLabel}</Badge>
          ) : null}
        </div>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button onClick={onPublishClick} disabled={disabled}>
                {submitting ? "Publishing…" : "Validate & Publish"}
              </Button>
            </TooltipTrigger>
            {status === "saving" ? (
              <TooltipContent>Finish saving before publishing</TooltipContent>
            ) : null}
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="mt-2 text-sm text-muted-foreground">
        {statusLabel ? <span>Status: {statusLabel}</span> : null}
        {lastSavedAt ? (
          <span className="ml-3">
            Last saved: {new Date(lastSavedAt).toLocaleString()}
          </span>
        ) : null}
      </div>

      <Separator className="my-4" />

      {stale ? (
        <div className="mb-4">
          <div className="rounded-md border border-yellow-400/50 bg-yellow-50 p-3 text-sm text-yellow-900 dark:bg-yellow-950 dark:text-yellow-300">
            <div className="flex items-center justify-between">
              <span>Draft is stale. Reload to continue.</span>
              <Button size="sm" variant="secondary" onClick={onReloadDraft}>
                Reload Draft
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {errors && errors.length > 0 ? (
        <div ref={errorsRef} className="mb-4">
          <ValidationErrors errors={errors} />
        </div>
      ) : null}

      {/* Placeholder editor body; real editor canvas out of scope for this task */}
      <div className="mt-6 text-sm text-muted-foreground">
        Build your quiz content here. Publishing validates the current Draft and
        snapshots a Release.
      </div>

      <PublishSuccessModal
        open={successOpen}
        onOpenChange={setSuccessOpen}
        version={success?.version ?? null}
        releaseId={success?.releaseId ?? null}
        previewUrl={previewUrl}
      />
    </div>
  );
}
