import React, { forwardRef, useImperativeHandle, useRef } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, act } from "@testing-library/react";
import type { QuizDraftPayload } from "@aery/types";
import type { Id } from "@aery/backend/_generated/dataModel";
import { useQuizDraft } from "../use-quiz-draft";

// Mocks for Convex hooks (websocket-backed in real app)
const mockGetDraft = vi.fn();
const mockUpsertDraft = vi.fn();

vi.mock("convex/react", () => {
  return {
    useQuery: (fnRef: unknown, args: unknown) => {
      void fnRef;
      return mockGetDraft(args);
    },
    useMutation: (fnRef: unknown) => {
      void fnRef;
      return mockUpsertDraft;
    },
  };
});

// Mock api object to satisfy import in hook (values ignored by our mocked hooks)
vi.mock("@aery/backend/_generated/api", () => ({
  api: {
    quizzes: {
      queries: { getDraft: {} },
      mutations: { upsertDraft: {} },
    },
  },
}));

type Exposed = {
  latest: ReturnType<typeof useQuizDraft> | null;
};

const Harness = forwardRef<Exposed, { quizId: Id<"quizzes"> }>(function Harness(
  { quizId },
  ref,
) {
  const latestRef = useRef<Exposed["latest"]>(null);
  const hook = useQuizDraft(quizId);
  latestRef.current = hook;
  useImperativeHandle(ref, () => ({ latest: latestRef.current }));
  return null;
});

function getLocalSnapshotKey(quizId: string) {
  return `aery.draft.${quizId}`;
}

describe("useQuizDraft", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    mockGetDraft.mockReset();
    mockUpsertDraft.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("hydrates from server draft when present", async () => {
    const quizId = "q1" as Id<"quizzes">;
    const serverPayload: QuizDraftPayload = {
      Q: [],
      L: { results: { mode: "ai-predefined" } },
      C: {},
    };
    const serverUpdatedAt = 1111;
    mockGetDraft.mockReturnValue({
      payload: serverPayload,
      updatedAt: serverUpdatedAt,
    });
    const ref = React.createRef<Exposed>();
    await act(async () => {
      render(<Harness ref={ref} quizId={quizId} />);
      await Promise.resolve();
    });
    const latestObj = ref.current?.latest ?? null;
    expect(latestObj).not.toBeNull();
    expect(latestObj!.state).toEqual(serverPayload);
    expect(latestObj!.lastSavedAt).toBe(serverUpdatedAt);
  });
  it("prefers newer local snapshot over older server draft", async () => {
    const quizIdStr = "q2";
    const quizId = quizIdStr as Id<"quizzes">;
    const olderServer = {
      payload: { Q: [], L: { results: { mode: "ai-predefined" } }, C: {} },
      updatedAt: 200,
    };
    const newerLocal: {
      payload: QuizDraftPayload;
      updatedAt: number;
      source: "local";
    } = {
      payload: {
        Q: [],
        L: { results: { mode: "ai-predefined" } },
        C: { brandColor: "#abc" },
      },
      updatedAt: 500,
      source: "local",
    };
    localStorage.setItem(
      getLocalSnapshotKey(quizIdStr),
      JSON.stringify(newerLocal),
    );
    mockGetDraft.mockReturnValue(olderServer);
    const ref = React.createRef<Exposed>();
    await act(async () => {
      render(<Harness ref={ref} quizId={quizId} />);
      await Promise.resolve();
    });
    const latestObj = ref.current?.latest ?? null;
    expect(latestObj).not.toBeNull();
    expect(latestObj!.state?.C?.brandColor).toBe("#abc");
  });
  it("writes debounced local snapshot after ~10s", () => {
    const quizIdStr = "q3";
    const quizId = quizIdStr as Id<"quizzes">;
    mockGetDraft.mockReturnValue(null);
    mockUpsertDraft.mockResolvedValue({
      ok: true,
      updatedAt: Date.now(),
      draftId: "d1",
    });
    const refObj = React.createRef<Exposed>();
    render(<Harness ref={refObj} quizId={quizId} />);
    const latest = () => refObj.current!.latest!;
    // Update state
    act(() => {
      latest().setState({ C: { brandColor: "#123" } });
    });
    // Advance ~10s for local debounce
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    const snapshot = JSON.parse(
      localStorage.getItem(getLocalSnapshotKey(quizIdStr)) || "null",
    );
    expect(snapshot?.payload?.C?.brandColor).toBe("#123");
  });

  it("autosaves to server after ~30s and transitions to saved", async () => {
    const quizIdStr = "q4";
    const quizId = quizIdStr as Id<"quizzes">;
    mockGetDraft.mockReturnValue(null);
    const savedAt = 9_999_999;
    mockUpsertDraft.mockResolvedValue({
      ok: true,
      updatedAt: savedAt,
      draftId: "d42",
    });
    const refObj = React.createRef<Exposed>();
    render(<Harness ref={refObj} quizId={quizId} />);
    const latest = () => refObj.current!.latest!;
    act(() => {
      latest().setState({ C: { brandColor: "#456" } });
    });
    // Advance ~30s to trigger server autosave
    await act(async () => {
      vi.advanceTimersByTime(30_000);
      // allow promises to flush
      await Promise.resolve();
    });
    expect(mockUpsertDraft).toHaveBeenCalledTimes(1);
    expect(latest().status).toBe("saved");
    expect(latest().dirty).toBe(false);
    expect(latest().lastSavedAt).toBe(savedAt);
  });

  it("retries on transient failure and succeeds later", async () => {
    const quizIdStr = "q5";
    const quizId = quizIdStr as Id<"quizzes">;
    mockGetDraft.mockReturnValue(null);
    const err = new Error("network down");
    const savedAt = 7_777_777;
    mockUpsertDraft
      .mockRejectedValueOnce(err) // first attempt fails
      .mockResolvedValueOnce({ ok: true, updatedAt: savedAt, draftId: "d2" }); // retry succeeds

    const refObj = React.createRef<Exposed>();
    render(<Harness ref={refObj} quizId={quizId} />);
    const latest = () => refObj.current!.latest!;
    act(() => {
      latest().setState({ C: { brandColor: "#999" } });
    });
    // First autosave tick
    await act(async () => {
      vi.advanceTimersByTime(30_000);
      await Promise.resolve();
    });
    expect(latest().status).toBe("error");
    // Backoff retry (1s initial) schedules the autosave loop again (30s)
    await act(async () => {
      vi.advanceTimersByTime(1_000 + 30_000);
      await Promise.resolve();
    });
    expect(mockUpsertDraft).toHaveBeenCalledTimes(2);
    expect(latest().status).toBe("saved");
    expect(latest().lastSavedAt).toBe(savedAt);
  });
});
