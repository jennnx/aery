import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import SettingsSwitch from '@/components/common/settings-switch';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import LeadFieldGrid from '@/components/canvas/settings/lead-field-grid';
import type { LeadFields } from '@/lib/quiz-lead-utils';
import type { CustomField } from '@aery/types';

export default function LeadSettings() {
  const draft = useQuizDraftStore(s => s.draft);
  const setFields = useQuizDraftStore(s => s.setLeadFields);
  const setConsentRequired = useQuizDraftStore(
    s => s.setLeadMarketingConsentRequired
  );
  const setConsentLabel = useQuizDraftStore(
    s => s.setLeadMarketingConsentLabel
  );
  const setPrivacyLink = useQuizDraftStore(s => s.setLeadPrivacyLink);
  const addCustomField = useQuizDraftStore(s => s.addLeadCustomField);
  const removeCustomField = useQuizDraftStore(s => s.removeLeadCustomField);

  const lead = draft?.C?.lead;

  function toggleField(field: LeadFields[number]) {
    const current = (lead?.fields ?? []) as LeadFields;
    const has = current.includes(field);
    const next = has ? current.filter(f => f !== field) : [...current, field];
    setFields(next);
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1 text-xs font-semibold text-gray-500">
          Lead Collection
        </div>
      </div>

      <div>
        <Label className="mb-1 block text-sm font-medium">Fields</Label>
        <LeadFieldGrid
          selected={(lead?.fields ?? []) as LeadFields}
          onToggle={toggleField}
          customFields={(lead?.customFields ?? []) as Array<CustomField>}
          onAddCustomField={addCustomField}
          onRemoveCustomField={removeCustomField}
        />
      </div>

      <div className="space-y-2">
        <SettingsSwitch
          id="lead-consent-required"
          label="Marketing consent required"
          checked={Boolean(lead?.marketingConsent?.required)}
          onCheckedChange={v => setConsentRequired(Boolean(v))}
        />
        <div>
          <Label className="mb-1 block text-sm font-medium">
            Consent label
          </Label>
          <Input
            value={lead?.marketingConsent?.label ?? ''}
            onChange={e => setConsentLabel(e.target.value)}
            disabled={!lead?.marketingConsent?.required}
            aria-disabled={!lead?.marketingConsent?.required}
            placeholder="I agree to receive updates"
          />
        </div>
        <div>
          <Label className="mb-1 block text-sm font-medium">Privacy link</Label>
          <Input
            value={lead?.privacyLink ?? ''}
            onChange={e => setPrivacyLink(e.target.value || undefined)}
            placeholder="https://example.com/privacy"
          />
        </div>
      </div>
    </div>
  );
}
