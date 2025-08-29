import { Label } from "@aery/ui/components/label";
import { Input } from "@aery/ui/components/input";
import { Checkbox } from "@aery/ui/components/checkbox";
import { Select } from "@aery/ui/components/select";
import { useQuizDraftStore } from "@/hooks/use-quiz-draft-store";

export default function LeadGateSettings() {
  const draft = useQuizDraftStore((s) => s.draft);
  const setEnabled = useQuizDraftStore((s) => s.setLeadGateEnabled);
  const setRequired = useQuizDraftStore((s) => s.setLeadGateRequired);
  const setFields = useQuizDraftStore((s) => s.setLeadGateFields);
  const setIndex = useQuizDraftStore((s) => s.setLeadGateShowBeforeIndex);
  const setConsentRequired = useQuizDraftStore(
    (s) => s.setLeadGateMarketingConsentRequired,
  );
  const setConsentLabel = useQuizDraftStore(
    (s) => s.setLeadGateMarketingConsentLabel,
  );
  const setPrivacyLink = useQuizDraftStore((s) => s.setLeadGatePrivacyLink);

  const lg = draft?.C?.leadGate;
  const qLen = draft?.Q?.length ?? 0;

  function toggleField(field: "email" | "name" | "phone") {
    const current = (lg?.fields ?? []) as Array<"email" | "name" | "phone">;
    const has = current.includes(field);
    const next = has ? current.filter((f) => f !== field) : [...current, field];
    setFields(next);
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-semibold text-gray-500 mb-1">
          Lead Collection
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            checked={Boolean(lg?.enabled)}
            onCheckedChange={(v) => setEnabled(Boolean(v))}
            id="leadgate-enabled"
          />
          <Label htmlFor="leadgate-enabled" className="text-sm font-semibold">
            Enable Lead Collection
          </Label>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          checked={Boolean(lg?.required)}
          onCheckedChange={(v) => setRequired(Boolean(v))}
          id="leadgate-required"
        />
        <Label htmlFor="leadgate-required" className="text-sm font-medium">
          Required (must complete to continue)
        </Label>
      </div>

      <div>
        <Label className="text-sm font-medium mb-1 block">Fields</Label>
        <div className="flex gap-3">
          {(["email", "name", "phone"] as const).map((f) => (
            <label key={f} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-blue-600"
                checked={(lg?.fields ?? []).includes(f)}
                onChange={() => toggleField(f)}
              />
              <span className="capitalize">{f}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-sm font-medium mb-1 block">
          Show lead gate before index
        </Label>
        <Select.Root
          value={
            lg?.leadGateShowBeforeIndex === null
              ? "end"
              : String(lg?.leadGateShowBeforeIndex ?? "end")
          }
          onValueChange={(v: string) => {
            if (v === "end") setIndex(null);
            else
              setIndex(Math.max(0, Math.min(Number(v), Math.max(0, qLen - 1))));
          }}
        >
          <Select.Trigger>
            <Select.Value>
              {(value: string) => (
                <span>
                  {value === "end"
                    ? "After last question"
                    : `Before Q${Number(value) + 1}`}
                </span>
              )}
            </Select.Value>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner
              className="outline-none select-none z-[9999]"
              side="bottom"
              align="center"
              sideOffset={8}
              positionMethod="absolute"
            >
              <Select.Popup>
                <Select.Item value="end">After last question</Select.Item>
                {Array.from({ length: qLen }, (_, i) => (
                  <Select.Item key={i} value={String(i)}>
                    {i === 0 ? "Before Q1 (start)" : `Before Q${i + 1}`}
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Checkbox
            checked={Boolean(lg?.marketingConsent?.required)}
            onCheckedChange={(v) => setConsentRequired(Boolean(v))}
            id="leadgate-consent-required"
          />
          <Label
            htmlFor="leadgate-consent-required"
            className="text-sm font-medium"
          >
            Marketing consent required
          </Label>
        </div>
        <div>
          <Label className="text-sm font-medium mb-1 block">
            Consent label
          </Label>
          <Input
            value={lg?.marketingConsent?.label ?? ""}
            onChange={(e) => setConsentLabel(e.target.value)}
            disabled={!lg?.marketingConsent?.required}
            aria-disabled={!lg?.marketingConsent?.required}
            placeholder="I agree to receive updates"
          />
        </div>
        <div>
          <Label className="text-sm font-medium mb-1 block">Privacy link</Label>
          <Input
            value={lg?.privacyLink ?? ""}
            onChange={(e) => setPrivacyLink(e.target.value || undefined)}
            placeholder="https://example.com/privacy"
          />
        </div>
      </div>
    </div>
  );
}
