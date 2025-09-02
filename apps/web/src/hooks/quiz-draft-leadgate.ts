import type { QuizDraftPayload, CustomField } from '@aery/types';
import {
  getLeadGateConfig,
  type LeadGateConfig,
  type LeadGateFields,
} from '@/lib/quiz-leadgate-utils';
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

type DraftShape = {
  draft: QuizDraftPayload | null;
  dirty: boolean;
  status: string;
  error?: string;
};

export type CreateLeadGateSlice = (
  set: (fn: (state: DraftShape) => void) => void,
  get: () => DraftShape
) => LeadGateSliceActions;

export const createLeadGateSlice: CreateLeadGateSlice = (set, get) => {
  const updateLeadGate = (
    updater:
      | Partial<LeadGateConfig>
      | ((prev: LeadGateConfig) => Partial<LeadGateConfig> | LeadGateConfig)
  ): void => {
    set(state => {
      const d = state.draft;
      if (!d) return;
      const prev = getLeadGateConfig(d);
      const patch =
        typeof updater === 'function'
          ? (
              updater as (
                p: LeadGateConfig
              ) => Partial<LeadGateConfig> | LeadGateConfig
            )(prev)
          : updater;
      const next: LeadGateConfig = { ...prev, ...patch } as LeadGateConfig;
      state.draft = {
        ...d,
        C: { ...(d.C ?? {}), leadGate: next },
      } as QuizDraftPayload;
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
    });
  };

  return {
    setLeadGateEnabled: enabled => updateLeadGate({ enabled }),
    setLeadGateRequired: required => updateLeadGate({ required }),
    setLeadGateFields: fields =>
      updateLeadGate({ fields: Array.from(new Set(fields)) as LeadGateFields }),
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
      const safe = Math.max(0, Math.min(Math.floor(index), qLen - 1));
      updateLeadGate({ leadGateShowBeforeIndex: safe });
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
      updateLeadGate(prev => ({
        customFields: [...(prev.customFields ?? []), field],
      })),
    removeLeadGateCustomField: fieldId =>
      updateLeadGate(prev => ({
        customFields: (prev.customFields ?? []).filter(f => f.id !== fieldId),
      })),
  };
};
