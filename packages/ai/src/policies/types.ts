// Intentionally allow any types for ui message generic, to match the AI SDK types
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { UIMessage } from 'ai';

export type ExtractTools<Message extends UIMessage> = Message extends UIMessage<
  any,
  any,
  infer TOOLS
>
  ? TOOLS
  : never;

export type InputPolicyContext<Message extends UIMessage> = {
  // Future-proof in case we want to add more context
  messages: Message[];
};

export type SubmitPolicyContext<Message extends UIMessage> =
  InputPolicyContext<Message> & {
    /** The current text the user is trying to submit */
    input: string;
  };

export type InputPolicyRule<Message extends UIMessage> = (
  ctx: InputPolicyContext<Message>
) => boolean;

export type SubmitDecision = { ok: true } | { ok: false; reason?: string };

export type SubmitPolicyRule<Message extends UIMessage> = (
  ctx: SubmitPolicyContext<Message>
) => SubmitDecision;
