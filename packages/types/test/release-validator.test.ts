import { describe, it, expect } from "vitest";
import { validateReleasePayload } from "../src/index.js";
import { baseQ } from "./fixtures/release-base.js";

describe("validateReleasePayload", () => {
  it("accepts static-predefined happy path", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
        leadGate: {
          enabled: true,
          required: false,
          fields: ["email"],
          marketingConsent: { label: "ok", required: false },
        },
      },
      results: {
        outcomes: [
          { id: "o1", title: "Starter", markdownBody: "..." },
          { id: "o2", title: "Pro", markdownBody: "..." },
        ],
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "user_1",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it("rejects ai-predefined missing routerPrompt", () => {
    const payload = {
      Q: baseQ,
      L: { results: { mode: "ai-predefined" } },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (res.ok === false) {
      expect(res.errors.join("\n")).toMatch(/aiPredefined\.routerPrompt/);
    }
  });

  it("accepts ai-predefined happy path", () => {
    const payload = {
      Q: baseQ,
      L: { results: { mode: "ai-predefined" } },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: {
        outcomes: [
          { id: "o1", title: "A", markdownBody: "..." },
          { id: "o2", title: "B", markdownBody: "..." },
        ],
        aiPredefined: { routerPrompt: "Route to best outcome" },
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it("rejects numeric op on non-numeric question", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
        eligibility: {
          logic: "AND",
          rules: [
            { questionId: "q3", op: ">=", value: 18 }, // q3 is shortText(text)
          ],
        },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (res.ok === false) {
      expect(res.errors.join("\n")).toMatch(/numeric operator/);
    }
  });

  it("accepts numeric op on shortText(number)", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
        eligibility: {
          logic: "AND",
          rules: [{ questionId: "q4", op: ">=", value: 18 }],
        },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: {
        outcomes: [{ id: "o1", title: "A", markdownBody: "..." }],
        ineligible: { title: "Sorry", markdownBody: "..." },
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it("requires ineligible when rules present", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
        eligibility: {
          logic: "AND",
          rules: [{ questionId: "q2", op: ">=", value: 3 }],
        },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (res.ok === false) {
      expect(res.errors.join("\n")).toMatch(/results\.ineligible/);
    }
  });

  it("errors on duplicate question ids", () => {
    const payload = {
      Q: [
        ...baseQ,
        { ...baseQ[0], id: "q1" }, // duplicate id
      ],
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join("\n")).toMatch(/duplicate question id/);
  });

  it("errors on duplicate option ids within a question", () => {
    const qWithDup = {
      ...baseQ[0],
      options: [
        { id: "a", label: "A" },
        { id: "a", label: "A again" },
      ],
    };
    const payload = {
      Q: [qWithDup, baseQ[1], baseQ[2], baseQ[3]],
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join("\n")).toMatch(/duplicate option id/);
  });

  it("errors when aiChecks present but results.ineligible missing", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
        eligibility: {
          logic: "AND",
          aiChecks: [{ questionId: "q3", prompt: "p", model: "m" }],
        },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join("\n")).toMatch(/results\.ineligible/);
  });

  it("errors when aiCheck references non-existent question", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
        eligibility: {
          logic: "AND",
          aiChecks: [{ questionId: "qx", prompt: "p", model: "m" }],
        },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join("\n")).toMatch(/does not exist in Q/);
  });

  it("errors when aiCheck references non-shortText question", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
        eligibility: {
          logic: "AND",
          aiChecks: [{ questionId: "q2", prompt: "p", model: "m" }],
        },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok)
      expect(res.errors.join("\n")).toMatch(
        /must reference a shortText question/,
      );
  });

  it("errors: 'in' operator on likert", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
        eligibility: {
          logic: "AND",
          rules: [{ questionId: "q2", op: "in", value: ["a"] }],
        },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: {
        outcomes: [{ id: "o1", title: "A", markdownBody: "..." }],
        ineligible: { title: "x", markdownBody: "y" },
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join("\n")).toMatch(/'in' is only allowed/);
  });

  it("errors: 'contains' on shortText(number)", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
        eligibility: {
          logic: "AND",
          rules: [{ questionId: "q4", op: "contains", value: "x" }],
        },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: {
        outcomes: [{ id: "o1", title: "A", markdownBody: "..." }],
        ineligible: { title: "x", markdownBody: "y" },
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok)
      expect(res.errors.join("\n")).toMatch(/contains.*shortText\(text\)/);
  });

  it("errors: numeric op on single-select", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
        eligibility: {
          logic: "AND",
          rules: [{ questionId: "q1", op: ">=", value: 1 }],
        },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: {
        outcomes: [{ id: "o1", title: "A", markdownBody: "..." }],
        ineligible: { title: "x", markdownBody: "y" },
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join("\n")).toMatch(/numeric operator/);
  });

  it("errors: numeric op value must be number", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
        eligibility: {
          logic: "AND",
          rules: [{ questionId: "q2", op: ">=", value: "3" }],
        },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: {
        outcomes: [{ id: "o1", title: "A", markdownBody: "..." }],
        ineligible: { title: "x", markdownBody: "y" },
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join("\n")).toMatch(/must be a number/);
  });

  it("errors: leadGate enabled requires fields non-empty", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
        leadGate: { enabled: true, required: false, fields: [] },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join("\n")).toMatch(/leadGate\.fields/);
  });

  it("errors: leadGate fields must be supported keys", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
        leadGate: { enabled: true, required: false, fields: ["company"] },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok)
      expect(res.errors.join("\n")).toMatch(/C\.leadGate\.fields\[0\]/);
  });

  it("errors: marketingConsent.required true requires privacyLink", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
        leadGate: {
          enabled: true,
          required: false,
          fields: ["email"],
          marketingConsent: { label: "x", required: true },
        },
      },
      results: { outcomes: [{ id: "o1", title: "A", markdownBody: "..." }] },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join("\n")).toMatch(/privacyLink required/);
  });

  it("errors: unsupported placeholder in aiGenerated prompt", () => {
    const payload = {
      Q: baseQ,
      L: { results: { mode: "ai-generated" } },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: {
        aiGenerated: { prompt: { system: "s", userTemplate: "Using {foo}" } },
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });

  it("errors: static-predefined must not include AI prompt fields", () => {
    const payload = {
      Q: baseQ,
      L: {
        results: { mode: "static-predefined" },
        scoring: { mode: "majority" },
      },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: {
        outcomes: [{ id: "o1", title: "A", markdownBody: "..." }],
        aiGenerated: {
          prompt: { system: "s", userTemplate: "Using {answers}" },
        },
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });

  it("accepts ai-generated happy path", () => {
    const payload = {
      Q: baseQ,
      L: { results: { mode: "ai-generated" } },
      C: {
        brandColor: "#4F46E5",
        welcome: { title: "Welcome", bodyMarkdown: "..." },
      },
      results: {
        aiGenerated: {
          prompt: { system: "s", userTemplate: "Using {answers} for {goal}" },
        },
      },
      metadata: {
        version: 1,
        publishedAt: Date.now(),
        publishedBy: "u",
        goal: "generate-leads",
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });
});
