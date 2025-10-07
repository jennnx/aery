import type { QuizDraftPayload, CustomField } from '@aery/types';
import {
  getLeadConfig,
  type LeadConfig,
  type LeadFields,
} from '@/lib/quiz-lead-utils';
import {
  mutateDraft,
  uniqueArray,
} from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import type {
  SliceSet,
  SliceStoreBase,
} from '@/feature/quizzes/editor/hooks/quiz-draft-shared';

export type LeadSliceActions = {
  setLeadFields: (fields: LeadFields) => void;
  setLeadMarketingConsentRequired: (required: boolean) => void;
  setLeadMarketingConsentLabel: (label: string) => void;
  setLeadPrivacyLink: (url: string | undefined) => void;
  addLeadCustomField: (field: CustomField) => void;
  removeLeadCustomField: (fieldId: string) => void;
};

export const createLeadSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): LeadSliceActions => {
  const updateLead = (
    updater:
      | Partial<LeadConfig>
      | ((prev: LeadConfig) => Partial<LeadConfig> | LeadConfig)
  ): void => {
    mutateDraft(set, (state, draft) => {
      const prev = getLeadConfig(draft);
      const patch =
        typeof updater === 'function'
          ? (updater as (p: LeadConfig) => Partial<LeadConfig> | LeadConfig)(
              prev
            )
          : updater;
      const next: LeadConfig = { ...prev, ...patch };
      draft.C = { ...(draft.C ?? {}), lead: next } as QuizDraftPayload['C'];
    });
  };

  return {
    setLeadFields: fields => updateLead({ fields: uniqueArray(fields) }),
    setLeadMarketingConsentRequired: required =>
      updateLead(prev => ({
        marketingConsent: {
          label: prev.marketingConsent?.label ?? '',
          required,
        },
      })),
    setLeadMarketingConsentLabel: label =>
      updateLead(prev => ({
        marketingConsent: {
          label,
          required: prev.marketingConsent?.required ?? false,
        },
      })),
    setLeadPrivacyLink: url => updateLead({ privacyLink: url }),
    addLeadCustomField: field =>
      updateLead(prev => {
        const list = prev.customFields ?? [];
        if (list.some(f => f.id === field.id)) return { customFields: list };
        return { customFields: [...list, field] };
      }),
    removeLeadCustomField: fieldId =>
      updateLead(prev => ({
        customFields: (prev.customFields ?? []).filter(f => f.id !== fieldId),
      })),
  };
};
