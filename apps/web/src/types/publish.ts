export type PublishOk = { ok: true; releaseId: string; version: number };

export type PublishErr =
  | { ok: false; code: "VALIDATION_ERROR"; errors: string[]; message?: string }
  | { ok: false; code: "NO_CHANGES"; message?: string }
  | { ok: false; code: "STALE_DRAFT"; message?: string }
  | { ok: false; code: "UNAUTHORIZED" | "NOT_FOUND"; message?: string };

export type PublishRes = PublishOk | PublishErr;
