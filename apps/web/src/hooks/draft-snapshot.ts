import { QuizDraftPayloadSchema } from "@aery/types";
import type { QuizDraftPayload } from "@aery/types";

export type SnapshotSource = "local" | "server";

export type LocalSnapshot = {
  payload: QuizDraftPayload;
  updatedAt: number;
  source: SnapshotSource;
};

export function readLocalSnapshot(key: string): LocalSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      payload?: unknown;
      updatedAt?: unknown;
      source?: unknown;
    } | null;
    const ts = (parsed && parsed.updatedAt) as unknown;
    if (
      !parsed ||
      typeof ts !== "number" ||
      !Number.isFinite(ts) ||
      ts <= 0 ||
      !parsed.payload
    ) {
      return null;
    }
    const validated = QuizDraftPayloadSchema.safeParse(parsed.payload);
    if (!validated.success) return null;
    return {
      payload: validated.data,
      updatedAt: ts,
      source: (parsed.source === "local" || parsed.source === "server"
        ? parsed.source
        : "local") as SnapshotSource,
    };
  } catch {
    return null;
  }
}

export function writeLocalSnapshot(
  key: string,
  payload: QuizDraftPayload,
  updatedAt: number,
  source: SnapshotSource,
): void {
  if (typeof window === "undefined") return;
  try {
    const ts =
      typeof updatedAt === "number" &&
      Number.isFinite(updatedAt) &&
      updatedAt > 0
        ? updatedAt
        : Date.now();
    window.localStorage.setItem(
      key,
      JSON.stringify({ payload, updatedAt: ts, source }),
    );
  } catch {
    // ignore quota errors
  }
}
