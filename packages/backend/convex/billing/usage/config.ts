import type { UsageEventType } from './types';

export type NominalCost = {
  aiCredits: number; // positive = spend, negative = refund
  leads: number; // positive = spend, negative = refund
};

export const NOMINAL_COSTS: Record<UsageEventType, NominalCost> = {
  LEAD_CAPTURED: { aiCredits: 0, leads: 1 }, // freebies overlay can zero out leads
  PREVIEW_RESULT: { aiCredits: 3, leads: 0 }, // freebies overlay can zero out aiCredits
  QUIZ_CREATE: { aiCredits: 15, leads: 0 },
  PROFILE_CREATE: { aiCredits: 15, leads: 0 },
  MAGIC_EDIT_PAGE: { aiCredits: 1, leads: 0 },
  MAGIC_EDIT_INLINE: { aiCredits: 0, leads: 0 },
  EDITOR_CHAT_TOOL: { aiCredits: 3, leads: 0 },
};

export const FREEBIES = {
  WATERMARK_LIFETIME_FREE_LEADS: 100,
  WEEKLY_FREE_PREVIEWS: 30,
};
