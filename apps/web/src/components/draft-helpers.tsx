import { useCallback, useMemo } from "react";
import type { QuizDraftPayload } from "@aery/types";
import { Button } from "@aery/ui/components/button";
import { Card } from "@aery/ui/components/card";
import { toast } from "@aery/ui/components/sonner";

type DraftHelpersProps = {
  state: QuizDraftPayload | null;
  setState: (patch: Partial<QuizDraftPayload>) => void;
  disabled?: boolean;
  publishedBy: string | null;
  dirty: boolean;
  status: string;
  lastSavedAt?: number;
  storageKey: string;
};

export default function DraftHelpers({
  state,
  setState,
  disabled,
  publishedBy,
  dirty,
  status,
  lastSavedAt,
  storageKey,
}: DraftHelpersProps) {
  const onAutofillMinimal = useCallback(async () => {
    const publisher = publishedBy ?? "dev";
    const randomColor = `#${Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, "0")
      .toUpperCase()}`;
    setState({
      Q: [
        {
          id: "q1",
          type: "single",
          prompt: "Which option best describes you?",
          required: true,
          validation: { allowNullIfOptional: false },
          options: [
            { id: "a", label: "Option A" },
            { id: "b", label: "Option B" },
          ],
        },
      ],
      L: { results: { mode: "ai-generated" } },
      C: {
        brandColor: randomColor,
        welcome: { title: "Welcome!", bodyMarkdown: "Let's get started." },
      },
      results: {
        aiGenerated: {
          prompt: {
            system:
              "You are a concise assistant who writes short, friendly results.",
            userTemplate:
              "Using {answers} and {goal}, write a short personalized result.",
          },
        },
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: publisher,
        goal: "generate-leads",
      },
    });
  }, [publishedBy, setState]);

  const draftJson = useMemo(() => {
    try {
      return JSON.stringify(state ?? {}, null, 2);
    } catch {
      return "{}";
    }
  }, [state]);

  const localMeta = useMemo(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        payload?: unknown;
        updatedAt?: number;
        source?: string;
      } | null;
      if (!parsed) return null;
      return {
        source: parsed.source ?? "unknown",
        updatedAt: parsed.updatedAt ?? null,
        payloadBytes: parsed.payload
          ? new Blob([JSON.stringify(parsed.payload)]).size
          : 0,
      };
    } catch {
      return null;
    }
  }, [storageKey]);

  return (
    <div className="mb-4 rounded-md border border-border/60 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Temporary: Draft helpers</h2>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={onAutofillMinimal}
            disabled={disabled}
          >
            Autofill minimal draft
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              void navigator.clipboard.writeText(draftJson);
              toast.success("Draft JSON copied");
            }}
          >
            Copy JSON
          </Button>
        </div>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Card className="p-3">
          <div className="text-xs text-muted-foreground mb-2">Draft state</div>
          <div className="text-sm space-y-1">
            <div>
              <span className="font-medium">Status:</span> {status}
            </div>
            <div>
              <span className="font-medium">Dirty:</span>{" "}
              {dirty ? "true" : "false"}
            </div>
            <div>
              <span className="font-medium">Last saved:</span>{" "}
              {lastSavedAt ? new Date(lastSavedAt).toLocaleString() : "—"}
            </div>
          </div>
        </Card>
        <Card className="p-3">
          <div className="text-xs text-muted-foreground mb-2">
            Local snapshot
          </div>
          <div className="text-sm space-y-1">
            <div>
              <span className="font-medium">Source:</span>{" "}
              {localMeta?.source ?? "—"}
            </div>
            <div>
              <span className="font-medium">Updated:</span>{" "}
              {localMeta?.updatedAt
                ? new Date(localMeta.updatedAt).toLocaleString()
                : "—"}
            </div>
            <div>
              <span className="font-medium">Payload size:</span>{" "}
              {localMeta ? `${localMeta.payloadBytes} bytes` : "—"}
            </div>
          </div>
        </Card>
      </div>
      <div className="mt-3">
        <pre className="text-xs max-h-96 overflow-auto whitespace-pre-wrap break-words">
          {draftJson}
        </pre>
      </div>
    </div>
  );
}
