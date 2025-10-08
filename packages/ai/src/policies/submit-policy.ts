import type { UIMessage } from 'ai';
import {
  type SubmitDecision,
  type SubmitPolicyContext,
  type SubmitPolicyRule,
} from './types';

/**
 * A general-purpose submit policy engine that runs a set of rules
 * and returns a decision. The first rule to decide wins.
 */
export function shouldAllowSubmit<Message extends UIMessage>(
  ctx: SubmitPolicyContext<Message>,
  rules: ReadonlyArray<SubmitPolicyRule<Message>>
): SubmitDecision {
  for (const rule of rules) {
    const decision = rule(ctx);
    if (decision) return decision;
  }
  return { ok: true };
}

/**
 * See input-policy.ts for an example rule.
 */
