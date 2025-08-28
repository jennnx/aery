import { useState } from "react";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { AISparkleMini } from "@/components/onboarding/icons/ai-sparkle";

// Types kept explicit for clarity across states
export type ProfilingState = "idle" | "running" | "success" | "error";
export type ProfilingStep =
  | "classifying"
  | "researching"
  | "summarizing"
  | null;

type Props = {
  state: ProfilingState;
  step: ProfilingStep;
  summary?: string;
  onAbort?: () => void;
  abortBusy?: boolean;
};

// ---------- Helpers ----------
function getStepPercent(step: ProfilingStep): number {
  switch (step) {
    case "classifying":
      return 25;
    case "researching":
      return 75;
    case "summarizing":
      return 100;
    default:
      return 0;
  }
}

function getStepLabel(step: ProfilingStep): string {
  switch (step) {
    case "classifying":
      return "Classifying";
    case "researching":
      return "Researching";
    case "summarizing":
      return "Summarizing";
    default:
      return "";
  }
}

function getStateText(state: ProfilingState, step: ProfilingStep): string {
  if (state === "success") return "Business profile ready";
  if (state === "error") return "Profiling failed";
  if (state === "running") return `${getStepLabel(step)}…`;
  return "";
}

// ---------- UI building blocks (same file) ----------
function CardContainer({
  expanded,
  onToggle,
  children,
  clickable = false,
}: {
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  clickable?: boolean;
}) {
  return (
    <div
      role={clickable ? "button" : undefined}
      aria-expanded={clickable ? expanded : undefined}
      onClick={clickable ? onToggle : undefined}
      className={
        "group rounded-xl border border-gray-200 bg-white p-3 shadow-sm transition-colors " +
        (clickable ? "cursor-pointer hover:bg-gray-50" : "cursor-default")
      }
    >
      {children}
    </div>
  );
}

function HeaderRow({
  state,
  step,
  expanded,
  showChevron,
  onAbort,
  abortBusy,
}: {
  state: ProfilingState;
  step: ProfilingStep;
  expanded: boolean;
  showChevron: boolean;
  onAbort?: () => void;
  abortBusy?: boolean;
}) {
  const text = getStateText(state, step);
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        {state === "success" ? (
          <CheckCircle2 className="h-4 w-4 text-green-600" />
        ) : null}
        {state === "running" ? (
          <span
            className="inline-block h-4 w-4 rounded-full border border-gray-300 border-t-gray-900 animate-spin"
            aria-label="Loading"
          />
        ) : null}
        <div className="text-sm text-gray-800">{text}</div>
      </div>
      <div className="flex items-center gap-3">
        {state === "running" && onAbort && (
          <button
            className="text-xs text-gray-700 underline hover:text-gray-900 disabled:opacity-60 disabled:no-underline disabled:cursor-not-allowed disabled:pointer-events-none disabled:hover:text-gray-700"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!abortBusy) onAbort();
            }}
            disabled={abortBusy}
            aria-disabled={abortBusy}
            aria-busy={abortBusy}
          >
            {abortBusy ? "Canceling…" : "Cancel"}
          </button>
        )}
        {showChevron && (
          <ChevronDown
            className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${expanded ? "rotate-180" : "rotate-0"}`}
          />
        )}
      </div>
    </div>
  );
}

function ProgressBar({ percent }: { percent: number }) {
  return (
    <div className="mt-2 w-full rounded-full bg-gray-200 h-1">
      <div
        className="h-1 rounded-full bg-gray-900 transition-all duration-500 ease-out"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function SummarySection({ summary }: { summary?: string }) {
  return (
    <div className="mt-3 border-t border-gray-200 pt-3 text-sm text-gray-700 text-left">
      <div className="mb-2 text-left font-medium flex items-center gap-2">
        <AISparkleMini className="h-4 w-4 text-blue-400" />
        <span>Here&apos;s what we know about your business</span>
      </div>
      <p className="leading-relaxed text-left whitespace-pre-wrap">
        {summary && summary.trim().length > 0
          ? summary
          : "No summary available yet."}
      </p>
    </div>
  );
}

// ---------- Orchestrator ----------
export default function ProfilingStatus({
  state,
  step,
  summary,
  onAbort,
  abortBusy = false,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const percent = getStepPercent(step);
  const clickable = state === "success";

  return (
    <>
      <CardContainer
        expanded={expanded}
        onToggle={() => setExpanded((v) => !v)}
        clickable={clickable}
      >
        <HeaderRow
          state={state}
          step={step}
          expanded={expanded}
          showChevron={clickable}
          onAbort={state === "running" ? onAbort : undefined}
          abortBusy={abortBusy}
        />
        {state !== "success" && <ProgressBar percent={percent} />}
        {clickable && expanded && <SummarySection summary={summary} />}
      </CardContainer>

      {/* Debug controls removed to satisfy lint rule no-constant-binary-expression */}
    </>
  );
}
