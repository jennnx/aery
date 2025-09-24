import { tool } from 'ai';
import { z } from 'zod';

export const CREATE_QUIZ_FROM_DETAILS_TOOL_NAME = 'createQuizFromDetails';
export const createQuizFromDetailsTool = tool({
  name: CREATE_QUIZ_FROM_DETAILS_TOOL_NAME,
  description:
    'This tool displays your shortMessage, then a confirmation component to the user with your provided summary and full details. The component has two buttons: "Confirm" and "Edit".',
  inputSchema: z.object({
    shortMessage: z
      .string()
      .min(1)
      .describe(
        'Short message to display to the user above the confirmation component.'
      ),
    summary: z
      .string()
      .min(1)
      .describe('Concise summary of the quiz concept, audience, and goals.'),
    fullDetails: z
      .string()
      .min(1)
      .describe(
        'Full details of the quiz provided from the user. Include as much detail as possible.'
      ),
  }),
});
