import type { UIMessage } from 'ai';
import { type InputPolicyContext, type InputPolicyRule } from './types';

/**
 * A general-purpose input policy engine that runs a set of rules
 * and returns true if any rule decides to block input.
 */
export function shouldBlockInput<Message extends UIMessage>(
  ctx: InputPolicyContext<Message>,
  rules: ReadonlyArray<InputPolicyRule<Message>>
): boolean {
  for (const rule of rules) {
    const decision = rule(ctx);
    if (typeof decision === 'boolean') return decision;
  }
  return false;
}
/*
  1. Colocate the rule with the tool definition

  2. Ensure you give the tool a name. Callsites (agents/streamChat) must reference the
  tool by name. Example const tools = { [createMultipleChoiceMessageToolName]: createMultipleChoiceMessageTool };

  export const createMultipleChoiceMessageToolName =
    'createMultipleChoiceMessageTool' as const;

  3. Use appropriate generics to give proper type hints to the parts array
  
  export const ruleBlockInputWhenMultiChoiceDisallowsCustomInput = <
    Message extends UIMessage<
      unknown,
      UIDataTypes,
      Record<
        'createMultipleChoiceMessageTool',
        InferUITool<typeof createMultipleChoiceMessageTool>
      >
    >,
  >(
    ctx: InputPolicyContext<Message>
  ) => {
    const { messages } = ctx;
    const lastAssistant = getLastAssistant(messages);
    if (!lastAssistant) return false;

    const lastAssistantParts = lastAssistant.parts ?? [];
    
    4. Return a boolean indicating whether to block input

    return lastAssistantParts.some(
      part =>
        part.type === 'tool-createMultipleChoiceMessageTool' &&
        part.state === 'input-available' &&
        part.input?.allowCustomInput === false
    );
  };
*/
