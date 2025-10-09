import { Button } from '@aery/ui/components/button.tsx';
import { Label } from '@aery/ui/components/label.tsx';
import { Tabs, TabsList, TabsTrigger } from '@aery/ui/components/tabs.tsx';
import { Textarea } from '@aery/ui/components/textarea.tsx';
import { Link2, Settings2, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { CanvasLayout } from '../layout/canvas-layout.tsx';
import { CanvasSection, CanvasSwitch } from '../ui/canvas-section.tsx';
import { SectionHeader } from '../ui/section-header.tsx';
import { LeadSettings } from './lead-settings.tsx';

export default function LeadsCanvas() {
  const [mode, setMode] = useState<'smart' | 'custom'>('smart');
  const [customPrompt, setCustomPrompt] = useState('');

  const charactersUsed = useMemo(() => customPrompt.length, [customPrompt]);

  // Local-only preferences (UI stub; no persistence yet)
  const [autoSync, setAutoSync] = useState(false);
  const [dedupeByEmail, setDedupeByEmail] = useState(true);
  const [notifyOnLead, setNotifyOnLead] = useState(false);
  const [tagWithQuizTitle, setTagWithQuizTitle] = useState(true);

  return (
    <CanvasLayout className="max-w-5xl">
      <section
        className="flex h-full w-full flex-col gap-4 @xl:gap-6 @3xl:gap-8"
        aria-label="Lead management settings"
      >
        <SectionHeader
          icon={Users}
          pillLabel="Leads"
          title="Decide how Aery should capture and manage your leads"
          subtitle={
            "Aery will automatically fill your preferred lead fields from the respondent's answers — make sure your quiz includes questions for any fields you want to collect (like email)."
          }
        />

        <CanvasSection
          title="Lead handling instructions"
          subtitle="Choose the default behavior or provide plain-language instructions for the LLM."
          actions={
            <Tabs
              value={mode}
              onValueChange={v => setMode((v as 'smart' | 'custom') ?? 'smart')}
              className="p-0"
            >
              <TabsList className="grid w-full grid-cols-2 bg-transparent">
                <TabsTrigger
                  value="smart"
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
                >
                  Default
                </TabsTrigger>
                <TabsTrigger
                  value="custom"
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
                >
                  Custom
                </TabsTrigger>
              </TabsList>
            </Tabs>
          }
        >
          {mode === 'smart' ? (
            <p className="text-sm text-slate-700">
              <span className="font-medium">Intelligent default:</span> Aery will organize and
              (optionally) score leads according to your business goals. You can switch to custom
              instructions at any time.
            </p>
          ) : (
            <div>
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">LLM instructions</Label>
                <span className="text-xs text-slate-500">{charactersUsed}/4000</span>
              </div>
              <Textarea
                value={customPrompt}
                onChange={e => setCustomPrompt(e.target.value)}
                placeholder="Example: Store each lead with fullName, email, phone (optional), and company. Normalize phone to E.164. Join multi-select answers with commas. Tag with the quiz title. Use the respondent’s region if provided."
                maxLength={4000}
                className="mt-2 min-h-[160px]"
                aria-label="Lead handling instructions"
              />
              <div className="mt-2 text-xs text-slate-500">
                Plain text only. No points or scoring rules needed.
              </div>
            </div>
          )}
        </CanvasSection>

        <CanvasSection
          title="Fields & Consent"
          subtitle="Choose which fields to collect and what consent is required."
        >
          <LeadSettings />
        </CanvasSection>

        <CanvasSection
          title="Sync (optional)"
          actions={
            <CanvasSwitch
              id="lead-auto-sync"
              label="Auto-sync new leads"
              checked={autoSync}
              onCheckedChange={setAutoSync}
            />
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              No CRM connected yet. Connect your destination and map fields.
            </p>
            <div className="flex items-center gap-2">
              <Link to="/settings/integrations" aria-label="Open integrations">
                <Button variant="outline" size="sm" className="gap-2">
                  <Link2 className="h-4 w-4" /> Integrations
                </Button>
              </Link>
              <Button variant="secondary" size="sm" className="gap-2" disabled={true}>
                <Settings2 className="h-4 w-4" /> Field mapping
              </Button>
            </div>
          </div>
        </CanvasSection>

        <CanvasSection title="Preferences">
          <div className="grid gap-3">
            <CanvasSwitch
              id="lead-dedupe-email"
              label="Avoid duplicates by email"
              checked={dedupeByEmail}
              onCheckedChange={setDedupeByEmail}
            />
            <CanvasSwitch
              id="lead-notify"
              label="Email me when a new lead arrives"
              checked={notifyOnLead}
              onCheckedChange={setNotifyOnLead}
            />
            <CanvasSwitch
              id="lead-tag-title"
              label="Tag leads with quiz title"
              checked={tagWithQuizTitle}
              onCheckedChange={setTagWithQuizTitle}
            />
          </div>
        </CanvasSection>
      </section>
    </CanvasLayout>
  );
}
