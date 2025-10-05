import { useState, useMemo } from 'react';
import { Button } from '@aery/ui/components/button';
import { Label } from '@aery/ui/components/label';
import { Textarea } from '@aery/ui/components/textarea';
import { Tabs, TabsList, TabsTrigger } from '@aery/ui/components/tabs';
import { Link } from 'react-router';
import SettingsSwitch from '@/components/common/settings-switch';
import { LeadSettings } from '@/components/editor/settings/lead-settings';
import { Users, Link2, Settings2 } from 'lucide-react';
import { CanvasLayout } from './canvas-layout';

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
        className="flex h-full w-full flex-col gap-6"
        aria-label="Lead management settings"
      >
        <header className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-600">
            <Users className="h-3 w-3" /> Leads
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Decide how Aery should capture and manage your leads
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Aery will automatically fill your preferred lead fields from the
              respondent’s answers — make sure your quiz includes questions for
              any fields you want to collect (like email).
            </p>
          </div>
        </header>

        <section className="grid gap-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-slate-800">
                Lead handling instructions
              </h2>
              <p className="text-xs text-slate-500">
                Choose the default behavior or provide plain-language
                instructions for the LLM.
              </p>
            </div>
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
          </div>

          {mode === 'smart' ? (
            <div className="rounded-xl border border-slate-200 bg-white/70 p-4 text-sm text-slate-700 shadow-sm">
              <p>
                <span className="font-medium">Intelligent default:</span> Aery
                will organize and (optionally) score leads according to your
                business goals. You can switch to custom instructions at any
                time.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white/70 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">LLM instructions</Label>
                <span className="text-xs text-slate-500">
                  {charactersUsed}/4000
                </span>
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
        </section>

        <section className="grid gap-3">
          <h2 className="text-sm font-semibold text-slate-800">
            Fields & Consent
          </h2>
          <div className="rounded-xl border border-slate-200 bg-white/70 p-4 shadow-sm">
            <LeadSettings />
          </div>
        </section>

        <section className="grid gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Sync (optional)
            </h2>
            <SettingsSwitch
              id="lead-auto-sync"
              label="Auto-sync new leads"
              checked={autoSync}
              onCheckedChange={setAutoSync}
              labelClassName="text-xs font-medium"
            />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white/70 p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                No CRM connected yet. Connect your destination and map fields.
              </p>
              <div className="flex items-center gap-2">
                <Link
                  to="/settings/integrations"
                  aria-label="Open integrations"
                >
                  <Button variant="outline" size="sm" className="gap-2">
                    <Link2 className="h-4 w-4" /> Integrations
                  </Button>
                </Link>
                <Button
                  variant="secondary"
                  size="sm"
                  className="gap-2"
                  disabled
                >
                  <Settings2 className="h-4 w-4" /> Field mapping
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-3">
          <h2 className="text-sm font-semibold text-slate-800">Preferences</h2>
          <div className="rounded-xl border border-slate-200 bg-white/70 p-4 shadow-sm">
            <div className="grid gap-3">
              <SettingsSwitch
                id="lead-dedupe-email"
                label="Avoid duplicates by email"
                checked={dedupeByEmail}
                onCheckedChange={setDedupeByEmail}
              />
              <SettingsSwitch
                id="lead-notify"
                label="Email me when a new lead arrives"
                checked={notifyOnLead}
                onCheckedChange={setNotifyOnLead}
              />
              <SettingsSwitch
                id="lead-tag-title"
                label="Tag leads with quiz title"
                checked={tagWithQuizTitle}
                onCheckedChange={setTagWithQuizTitle}
              />
            </div>
          </div>
        </section>
      </section>
    </CanvasLayout>
  );
}
