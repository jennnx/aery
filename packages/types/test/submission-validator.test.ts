import { describe, it, expect } from "vitest";
import { validateSubmissionResult } from "../src/index.js";

describe("validateSubmissionResult", () => {
  it("accepts ai-predefined with router fields", () => {
    const result = {
      mode: "ai-predefined",
      outcomeId: "o1",
      outcomeTitle: "A",
      renderedMarkdown: "...",
      routerModel: "gpt-xyz",
      routerLatencyMs: 100,
      promptHash: "sha256:abc",
      routerTokenUsage: { inputTokens: 10, outputTokens: 5 },
    };
    const res = validateSubmissionResult(result);
    expect(res.ok).toBe(true);
  });

  it("rejects ai-generated with outcomeId fields", () => {
    const result = {
      mode: "ai-generated",
      renderedMarkdown: "...",
      genModel: "gpt-xyz",
      genLatencyMs: 100,
      promptHash: "sha256:abc",
      tokenUsage: { inputTokens: 10, outputTokens: 5 },
      outcomeId: "o1",
    } as unknown;
    const res = validateSubmissionResult(result);
    expect(res.ok).toBe(false);
  });

  it("rejects static-predefined missing outcome fields", () => {
    const result = {
      mode: "static-predefined",
      renderedMarkdown: "...",
    } as unknown;
    const res = validateSubmissionResult(result);
    expect(res.ok).toBe(false);
  });

  it("rejects ai-predefined missing router fields", () => {
    const result = {
      mode: "ai-predefined",
      outcomeId: "o1",
      outcomeTitle: "A",
      renderedMarkdown: "...",
    } as unknown;
    const res = validateSubmissionResult(result);
    expect(res.ok).toBe(false);
  });

  // Path formatting specifics are validated in format-json-path.test.ts.

  it("rejects ai-generated missing gen fields", () => {
    const result = {
      mode: "ai-generated",
      renderedMarkdown: "...",
    } as unknown;
    const res = validateSubmissionResult(result);
    expect(res.ok).toBe(false);
  });
});
