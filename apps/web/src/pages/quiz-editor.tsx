import { useCallback, useMemo, useRef, useState } from "react";
import { useParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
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
import { useAuthState } from "@/hooks/use-auth-state";
import DraftHelpers from "@/components/draft-helpers";

export default function QuizEditorPage() {
  const params = useParams<Record<"id", string | undefined>>();
  const id = params.id;
  if (!id) {
    throw new Error("Missing quiz id in route");
  }
  const quizId = id as Id<"quizzes">;

  const {
    state,
    setState,
    status,
    error,
    lastSavedAt,
    lastSavedAtRef,
    forceSave,
    resetToServer,
    dirty,
  } = useQuizDraft(quizId);

  const { user } = useAuthState();

  const publishDraft = useMutation(api.quizzes.mutations.publishDraft);
  const activateRelease = useMutation(api.quizzes.mutations.activateRelease);

  const releasesData = useQuery(api.quizzes.queries.listReleasesForQuiz, {
    quizId,
  });
  const releasesLoading = releasesData === undefined;

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[] | null>(null);
  const [stale, setStale] = useState(false);
  const [success, setSuccess] = useState<{
    version: number;
    releaseId: string;
  } | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);
  const [activatingId, setActivatingId] = useState<Id<"quizReleases"> | null>(
    null,
  );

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

  const onActivate = useCallback(
    async (releaseId: Id<"quizReleases">) => {
      setActivatingId(releaseId);
      try {
        const res = (await activateRelease({
          quizId,
          releaseId,
        })) as { ok: boolean; code?: string; message?: string };
        if (res.ok) {
          toast.success("Activated release");
        } else {
          toast.error(res.message ?? res.code ?? "Activation failed");
        }
      } catch {
        toast.error("Activation error");
      } finally {
        setActivatingId(null);
      }
    },
    [activateRelease, quizId],
  );

  // Autofill + JSON viewer moved into DraftHelpers component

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

      {/* Temporary helper tools to unblock publish flow */}
      <DraftHelpers
        state={state}
        setState={setState}
        disabled={disabled}
        publishedBy={user?.id ?? null}
        dirty={dirty}
        status={status}
        lastSavedAt={lastSavedAt}
        storageKey={`aery.draft.${quizId}`}
      />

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

      {/* Releases list (activate controls) */}
      <div className="mt-8">
        <h2 className="text-base font-medium">Releases</h2>
        <div className="mt-3 space-y-2">
          {releasesLoading ? (
            <div className="text-sm text-muted-foreground">
              Loading releases…
            </div>
          ) : releasesData && releasesData.releases.length > 0 ? (
            releasesData.releases.map((r) => {
              const isActive = releasesData.activeReleaseId === r._id;
              return (
                <div
                  key={r._id}
                  className="flex items-center justify-between rounded-md border px-3 py-2"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm">v{r.version}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(r.publishedAt).toLocaleString()}
                    </span>
                    {isActive ? (
                      <Badge variant="secondary">Active</Badge>
                    ) : null}
                  </div>
                  <div>
                    <Button
                      size="sm"
                      variant={isActive ? "secondary" : "default"}
                      disabled={isActive || activatingId === r._id}
                      onClick={() => onActivate(r._id as Id<"quizReleases">)}
                    >
                      {isActive
                        ? "Active"
                        : activatingId === r._id
                          ? "Activating…"
                          : "Activate"}
                    </Button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-sm text-muted-foreground">
              No releases yet. Publish to create your first release.
            </div>
          )}
        </div>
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
