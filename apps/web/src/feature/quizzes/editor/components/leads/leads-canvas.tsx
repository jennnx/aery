import { Button } from '@aery/ui/components/button';
import { Link2, Settings2, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { CanvasLayout } from '../layout/canvas-layout';
import { CanvasSection, CanvasSwitch } from '../ui/canvas-section';
import { SectionHeader } from '../ui/section-header';
import { LeadScoringSettings } from './lead-scoring-settings';

export default function LeadsCanvas() {
  const [autoSync, setAutoSync] = useState(false);

  return (
    <CanvasLayout className="max-w-5xl">
      <section
        className="flex h-full w-full flex-col gap-4 @xl:gap-6 @3xl:gap-8"
        aria-label="Lead management settings"
      >
        <SectionHeader
          icon={Users}
          pillLabel="Leads"
          title="Decide how Aery should process your leads"
          subtitle={'Customize what happens to incoming leads after they finish taking your quiz.'}
        />

        <CanvasSection
          title="Lead Scoring"
          subtitle="Choose how to score your incoming leads."
          className="p-0"
        >
          <LeadScoringSettings />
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
      </section>
    </CanvasLayout>
  );
}
