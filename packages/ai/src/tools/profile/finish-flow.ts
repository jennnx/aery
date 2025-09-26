import { tool } from 'ai';
import { z } from 'zod';

export const finishProfileFlowToolName = 'finishProfileFlowTool' as const;

// Minimal, UI-agnostic terminal tool to mark the profiling flow as finished.
// The agent calls this after the user confirms the detected business.
export const finishProfileFlowTool = tool({
  description:
    'Marks the business profiling flow as finished after user confirmation. No UI rendering is required.',
  inputSchema: z.object({
    summary: z
      .string()
      .optional()
      .describe('Optional one-line summary of the confirmed business.'),
  }),
});
