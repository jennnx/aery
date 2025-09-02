import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import { Checkbox } from '@aery/ui/components/checkbox';
import { Button } from '@aery/ui/components/button';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { getLeadGateConfig } from '@/lib/quiz-leadgate-utils';

export default function LeadPreviewPanel({ disabled }: { disabled: boolean }) {
  const draft = useQuizDraftStore(s => s.draft);
  const lg = getLeadGateConfig(draft);
  const qLen = draft?.Q?.length ?? 0;

  const orderedFields = [
    'email',
    'firstName',
    'lastName',
    'fullName',
    'phone',
    'address',
  ] as const;
  const fieldsToRender = orderedFields.filter(f => lg.fields.includes(f));

  const placementText = (() => {
    if (qLen <= 0) return 'After last question';
    const idx = lg.leadGateShowBeforeIndex;
    if (idx === null || idx === undefined) return 'After last question';
    if (idx >= qLen) return 'After last question';
    const safe = Math.max(0, Math.min(Math.floor(idx), Math.max(0, qLen - 1)));
    return safe === 0 ? 'Before Q1 (start)' : `Before Q${safe + 1}`;
  })();

  const showMarketingConsent = Boolean(
    lg.marketingConsent?.required || lg.marketingConsent?.label
  );

  const hasAnyControls =
    fieldsToRender.length > 0 ||
    (lg.customFields?.length ?? 0) > 0 ||
    showMarketingConsent;

  return (
    <div className="w-full max-w-md">
      <div className="mb-4 text-center text-xs text-gray-500">
        Will appear: <span className="font-medium">{placementText}</span>
      </div>

      {!hasAnyControls ? (
        <div
          className={`text-center text-sm ${disabled ? 'text-gray-400' : 'text-gray-500'}`}
        >
          No fields selected. Use the settings panel to choose fields.
        </div>
      ) : (
        <form className="space-y-4" onSubmit={e => e.preventDefault()}>
          {lg.formText ? (
            <div className="text-sm text-gray-700">{lg.formText}</div>
          ) : null}
          {fieldsToRender.map((field, i) => {
            const labelText = (() => {
              switch (field) {
                case 'email':
                  return 'Email';
                case 'firstName':
                  return 'First Name';
                case 'lastName':
                  return 'Last Name';
                case 'fullName':
                  return 'Full Name';
                case 'phone':
                  return 'Phone';
                case 'address':
                  return 'Address';
                default:
                  return 'Field';
              }
            })();
            const inputType =
              field === 'email'
                ? 'email'
                : field === 'phone'
                  ? 'tel'
                  : field === 'fullName'
                    ? 'text'
                    : 'text';
            const placeholder = (() => {
              switch (field) {
                case 'email':
                  return 'you@example.com';
                case 'phone':
                  return '+1 (555) 000-0000';
                case 'firstName':
                  return 'Jane';
                case 'lastName':
                  return 'Doe';
                case 'fullName':
                  return 'Jane Doe';
                case 'address':
                  return '123 Main St';
                default:
                  return '';
              }
            })();
            const inputId = `lead-${field}-${i}`;
            return (
              <div key={field}>
                <Label
                  htmlFor={inputId}
                  className="mb-1 block text-sm font-medium"
                >
                  {labelText}
                  {lg.required && <span className="ml-1 text-red-500">*</span>}
                </Label>
                <Input
                  id={inputId}
                  type={inputType}
                  placeholder={placeholder}
                  className="w-full"
                  disabled={disabled}
                  aria-disabled={disabled}
                  readOnly
                  aria-readonly="true"
                  required={lg.required}
                  aria-required={lg.required}
                />
              </div>
            );
          })}

          {(lg.customFields ?? []).map((cf, i) => {
            const inputId = `lead-custom-${cf.id}-${i}`;
            const type = cf.type === 'number' ? 'text' : cf.type; // preview only
            return (
              <div key={cf.id}>
                <Label
                  htmlFor={inputId}
                  className="mb-1 block text-sm font-medium"
                >
                  {cf.name}
                  {lg.required && <span className="ml-1 text-red-500">*</span>}
                </Label>
                <Input
                  id={inputId}
                  type={type}
                  placeholder={cf.name}
                  className="w-full"
                  disabled={disabled}
                  aria-disabled={disabled}
                  readOnly
                  aria-readonly="true"
                  required={lg.required}
                  aria-required={lg.required}
                />
              </div>
            );
          })}

          {showMarketingConsent ? (
            <div className="flex items-start gap-2">
              <Checkbox id="marketing-consent" disabled={disabled} />
              <Label htmlFor="marketing-consent" className="text-sm">
                {lg.marketingConsent?.label?.trim() ||
                  'I agree to receive updates'}
                {lg.marketingConsent?.required && (
                  <span className="ml-1 text-red-500">*</span>
                )}
              </Label>
            </div>
          ) : null}

          {lg.privacyLink ? (
            <div className="text-xs text-gray-500">
              By continuing you agree to our {''}
              <a
                href={lg.privacyLink}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-gray-700"
                onClick={e => e.preventDefault()}
              >
                privacy policy
              </a>
              .
            </div>
          ) : null}

          <div className="flex gap-2 pt-2">
            {!lg.required ? (
              <Button variant="outline" disabled aria-disabled="true">
                Skip
              </Button>
            ) : null}
            <Button className="flex-1" disabled aria-disabled="true">
              Continue
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
