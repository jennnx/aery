import { describe, it, expect } from "vitest";
import { validateReleasePayload } from "./validate";

const baseQ = [
  {
    id: "q1",
    type: "single",
    prompt: "Pick one",
    required: true,
    validation: { allowNullIfOptional: false },
    options: [
      { id: "a", label: "A" },
      { id: "b", label: "B" },
    ],
  },
];

const baseC = {
  brandColor: "#4F46E5",
  welcome: { title: "Welcome", bodyMarkdown: "..." },
  leadGate: { enabled: true, required: false, fields: ["email"] },
};

const baseMeta = {
  version: 1,
  publishedAt: Date.now(),
  publishedBy: "u",
  goal: "generate-leads" as const,
};

describe("backend/convex/quizzes/validate", () => {
  it("happy path: static-predefined", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
      },
      C: baseC,
      results: {
        outcomes: [{ id: "o1", title: "A", markdownBody: "..." }],
      },
      metadata: baseMeta,
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it("happy path: ai-predefined", () => {
    const payload = {
      Q: baseQ,
      L: { results: { mode: "ai-predefined" } },
      C: baseC,
      results: {
        outcomes: [{ id: "o1", title: "A", markdownBody: "..." }],
        aiPredefined: { routerPrompt: "Given answers..." },
      },
      metadata: baseMeta,
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it("happy path: ai-generated", () => {
    const payload = {
      Q: baseQ,
      L: { results: { mode: "ai-generated" } },
      C: baseC,
      results: {
        aiGenerated: {
          prompt: {
            system: "You are...",
            userTemplate: "Using {answers} and {goal}...",
          },
        },
      },
      metadata: baseMeta,
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it("fails: static-predefined missing outcomes/scoring", () => {
    const payload = {
      Q: baseQ,
      L: { results: { mode: "static-predefined" } },
      C: baseC,
      results: {},
      metadata: baseMeta,
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.join("\n")).toMatch(
        /outcomes required|scoring is required/,
      );
    }
  });

  it("fails: ai-predefined missing routerPrompt", () => {
    const payload = {
      Q: baseQ,
      L: { results: { mode: "ai-predefined" } },
      C: baseC,
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: baseMeta,
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.join("\n")).toMatch(/aiPredefined\.routerPrompt/);
    }
  });

  it("fails: ai-generated missing prompt", () => {
    const payload = {
      Q: baseQ,
      L: { results: { mode: "ai-generated" } },
      C: baseC,
      results: {},
      metadata: baseMeta,
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.join("\n")).toMatch(/aiGenerated\.prompt/);
    }
  });
});
