import { tool } from 'ai';
import { z } from 'zod';

export const createQuizFromDetailsTool = tool({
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

export const createMultipleChoiceMessageTool = tool({
  description:
    'This tool creates a multiple choice options message. In the UI, the user will see an assistant message, and below it, multiple choice option bubbles to choose from (or, if configured, enter their own answer).',
  inputSchema: z.object({
    message: z
      .string()
      .describe('The message to display above the multiple choice options.'),
    options: z
      .array(
        z.object({
          label: z.string().describe('The label of the option.'),
          letter: z.string().describe('The letter of the option.'),
        })
      )
      .describe('The options to display.'),
    allowCustomInput: z
      .boolean()
      .describe('Whether to allow the user to enter their own answer.'),
  }),
  outputSchema: z.object({
    chosenOption: z
      .string()
      .nullable()
      .describe('The chosen option, if the user chose an option.'),
    customInput: z
      .string()
      .nullable()
      .describe(
        'The custom input, if the user chose to fill in their own answer.'
      ),
  }),
});

export const createQuizIdeationChooseGoalMessageTool = tool({
  description:
    'This tool displays a message to the user asking them to choose their primary goal for the quiz. Call this as the first tool call if the user indicate they do not have a quiz idea in mind.',
  inputSchema: z.object({}),
  outputSchema: z.object({
    chosenOption: z.string().nullable().describe('The chosen option.'),
    customInput: z.string().nullable().describe('The custom input.'),
  }),
});
