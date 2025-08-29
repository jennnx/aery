import type { QuizDraftPayload } from "@aery/types";

export type LeadGateFields = Array<"email" | "name" | "phone">;
export type LeadGateConfig = {
  enabled: boolean;
  required: boolean;
  fields: LeadGateFields;
  leadGateShowBeforeIndex: number | null;
  marketingConsent?: { label: string; required: boolean };
  privacyLink?: string;
};

export function getLeadGateConfig(
  draft: QuizDraftPayload | null,
): LeadGateConfig {
  const lg = draft?.C?.leadGate as Partial<LeadGateConfig> | undefined;
  const rawIdx = lg?.leadGateShowBeforeIndex;
  const idx =
    typeof rawIdx === "number" && Number.isFinite(rawIdx)
      ? Math.max(0, Math.floor(rawIdx))
      : null;
  return {
    enabled: lg?.enabled ?? false,
    required: lg?.required ?? false,
    fields: Array.isArray(lg?.fields)
      ? (lg!.fields.filter(
          (f): f is LeadGateFields[number] =>
            f === "email" || f === "name" || f === "phone",
        ) as LeadGateFields)
      : [],
    leadGateShowBeforeIndex: idx,
    marketingConsent: lg?.marketingConsent,
    privacyLink: lg?.privacyLink,
  };
}
