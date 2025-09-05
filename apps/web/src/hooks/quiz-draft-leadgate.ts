import type { QuizDraftPayload, CustomField } from '@aery/types';
import {
  getLeadGateConfig,
  type LeadGateConfig,
  type LeadGateFields,
} from '@/lib/quiz-leadgate-utils';
import { clamp, mutateDraft, uniqueArray } from '@/hooks/quiz-draft-shared';
import type {
  SliceGet,
  SliceSet,
  SliceStoreBase,
} from '@/hooks/quiz-draft-shared';
// No store import here; set/get are injected by the store

export type LeadGateSliceActions = {
  setLeadGateEnabled: (enabled: boolean) => void;
  setLeadGateRequired: (required: boolean) => void;
  setLeadGateFields: (fields: LeadGateFields) => void;
  setLeadGateShowBeforeIndex: (index: number | null) => void;
  setLeadGateMarketingConsentRequired: (required: boolean) => void;
  setLeadGateMarketingConsentLabel: (label: string) => void;
  setLeadGatePrivacyLink: (url: string | undefined) => void;
  setLeadGateFormText: (text: string) => void;
  addLeadGateCustomField: (field: CustomField) => void;
  removeLeadGateCustomField: (fieldId: string) => void;
};

/**
 * Factory that builds the Lead Gate slice using the provided set/get.
 */
export const createLeadGateSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>,
  get: SliceGet<TState>
): LeadGateSliceActions => {
  const updateLeadGate = (
    updater:
      | Partial<LeadGateConfig>
      | ((prev: LeadGateConfig) => Partial<LeadGateConfig> | LeadGateConfig)
  ): void => {
    mutateDraft(set, (state, draft) => {
      const prev = getLeadGateConfig(draft);
      const patch =
        typeof updater === 'function'
          ? (
              updater as (
                p: LeadGateConfig
              ) => Partial<LeadGateConfig> | LeadGateConfig
            )(prev)
          : updater;
      const next: LeadGateConfig = { ...prev, ...patch };
      draft.C = { ...(draft.C ?? {}), leadGate: next } as QuizDraftPayload['C'];
    });
  };

  return {
    setLeadGateEnabled: enabled => updateLeadGate({ enabled }),
    setLeadGateRequired: required => updateLeadGate({ required }),
    setLeadGateFields: fields =>
      updateLeadGate({ fields: uniqueArray(fields) }),
    setLeadGateShowBeforeIndex: index => {
      if (index === null) {
        updateLeadGate({ leadGateShowBeforeIndex: null });
        return;
      }
      const qLen = get().draft?.Q?.length ?? 0;
      if (qLen === 0) {
        updateLeadGate({ leadGateShowBeforeIndex: null });
        return;
      }
      updateLeadGate({ leadGateShowBeforeIndex: clamp(index, 0, qLen - 1) });
    },
    setLeadGateMarketingConsentRequired: required =>
      updateLeadGate(prev => ({
        marketingConsent: {
          label: prev.marketingConsent?.label ?? '',
          required,
        },
      })),
    setLeadGateMarketingConsentLabel: label =>
      updateLeadGate(prev => ({
        marketingConsent: {
          label,
          required: prev.marketingConsent?.required ?? false,
        },
      })),
    setLeadGatePrivacyLink: url => updateLeadGate({ privacyLink: url }),
    setLeadGateFormText: text => updateLeadGate({ formText: text }),
    addLeadGateCustomField: field =>
      updateLeadGate(prev => {
        const list = prev.customFields ?? [];
        if (list.some(f => f.id === field.id)) return { customFields: list };
        return { customFields: [...list, field] };
      }),
    removeLeadGateCustomField: fieldId =>
      updateLeadGate(prev => ({
        customFields: (prev.customFields ?? []).filter(f => f.id !== fieldId),
      })),
  };
};
