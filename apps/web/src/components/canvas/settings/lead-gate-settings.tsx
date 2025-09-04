import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import SettingsSwitch from '@/components/common/settings-switch';
import { Select } from '@aery/ui/components/select';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import LeadFieldGrid from '@/components/canvas/settings/lead-field-grid';
import type { LeadGateFields } from '@/lib/quiz-leadgate-utils';
import type { CustomField } from '@aery/types';

export default function LeadGateSettings() {
  const draft = useQuizDraftStore(s => s.draft);
  const setEnabled = useQuizDraftStore(s => s.setLeadGateEnabled);
  const setRequired = useQuizDraftStore(s => s.setLeadGateRequired);
  const setFields = useQuizDraftStore(s => s.setLeadGateFields);
  const setIndex = useQuizDraftStore(s => s.setLeadGateShowBeforeIndex);
  const setConsentRequired = useQuizDraftStore(
    s => s.setLeadGateMarketingConsentRequired
  );
  const setConsentLabel = useQuizDraftStore(
    s => s.setLeadGateMarketingConsentLabel
  );
  const setPrivacyLink = useQuizDraftStore(s => s.setLeadGatePrivacyLink);
  const setFormText = useQuizDraftStore(s => s.setLeadGateFormText);
  const addCustomField = useQuizDraftStore(s => s.addLeadGateCustomField);
  const removeCustomField = useQuizDraftStore(s => s.removeLeadGateCustomField);

  const lg = draft?.C?.leadGate;
  const qLen = draft?.Q?.length ?? 0;

  function toggleField(
    field: 'email' | 'firstName' | 'lastName' | 'fullName' | 'phone' | 'address'
  ) {
    const current = (lg?.fields ?? []) as Array<
      'email' | 'firstName' | 'lastName' | 'fullName' | 'phone' | 'address'
    >;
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
        <SettingsSwitch
          id="leadgate-enabled"
          label="Enable Lead Collection"
          checked={Boolean(lg?.enabled)}
          onCheckedChange={v => setEnabled(Boolean(v))}
          labelClassName="text-sm font-semibold"
        />
      </div>

      <SettingsSwitch
        id="leadgate-required"
        label="Required"
        checked={Boolean(lg?.required)}
        onCheckedChange={v => setRequired(Boolean(v))}
      />

      <div>
        <Label className="mb-1 block text-sm font-medium">Lead Form Text</Label>
        <Input
          value={lg?.formText ?? ''}
          onChange={e => setFormText(e.target.value)}
          placeholder="Enter your information to see your results"
        />
      </div>

      <div>
        <Label className="mb-1 block text-sm font-medium">Fields</Label>
        <LeadFieldGrid
          selected={(lg?.fields ?? []) as LeadGateFields}
          onToggle={toggleField}
          customFields={(lg?.customFields ?? []) as Array<CustomField>}
          onAddCustomField={addCustomField}
          onRemoveCustomField={removeCustomField}
        />
      </div>

      <div>
        <Label className="mb-1 block text-sm font-medium">
          Show lead gate before index
        </Label>
        <Select.Root
          value={
            lg?.leadGateShowBeforeIndex === null
              ? 'end'
              : String(lg?.leadGateShowBeforeIndex ?? 'end')
          }
          onValueChange={(v: string) => {
            if (v === 'end') setIndex(null);
            else
              setIndex(Math.max(0, Math.min(Number(v), Math.max(0, qLen - 1))));
          }}
        >
          <Select.Trigger>
            <Select.Value>
              {(value: string) => (
                <span>
                  {value === 'end'
                    ? 'After last question'
                    : `Before Q${Number(value) + 1}`}
                </span>
              )}
            </Select.Value>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner
              className="z-[9999] outline-none select-none"
              side="bottom"
              align="center"
              sideOffset={8}
              positionMethod="absolute"
            >
              <Select.Popup>
                <Select.Item value="end">After last question</Select.Item>
                {Array.from({ length: qLen }, (_, i) => (
                  <Select.Item key={i} value={String(i)}>
                    {i === 0 ? 'Before Q1 (start)' : `Before Q${i + 1}`}
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </div>

      <div className="space-y-2">
        <SettingsSwitch
          id="leadgate-consent-required"
          label="Marketing consent required"
          checked={Boolean(lg?.marketingConsent?.required)}
          onCheckedChange={v => setConsentRequired(Boolean(v))}
        />
        <div>
          <Label className="mb-1 block text-sm font-medium">
            Consent label
          </Label>
          <Input
            value={lg?.marketingConsent?.label ?? ''}
            onChange={e => setConsentLabel(e.target.value)}
            disabled={!lg?.marketingConsent?.required}
            aria-disabled={!lg?.marketingConsent?.required}
            placeholder="I agree to receive updates"
          />
        </div>
        <div>
          <Label className="mb-1 block text-sm font-medium">Privacy link</Label>
          <Input
            value={lg?.privacyLink ?? ''}
            onChange={e => setPrivacyLink(e.target.value || undefined)}
            placeholder="https://example.com/privacy"
          />
        </div>
      </div>
    </div>
  );
}
