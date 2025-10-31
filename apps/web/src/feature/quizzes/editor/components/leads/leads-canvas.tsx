import { api } from '@aery/backend/_generated/api';
import { Button } from '@aery/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@aery/ui/components/empty';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@aery/ui/components/item';
import { Label } from '@aery/ui/components/label';
import { toast } from '@aery/ui/components/sonner';
import { Switch } from '@aery/ui/components/switch';
import { useMutation, useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { Link2, Users } from 'lucide-react';
import { Link } from 'react-router';
import hubspotLogo from '@/assets/hubspot.webp';
import pipedriveLogo from '@/assets/pipedrive.webp';
import { useAuthState } from '@/hooks/use-auth-state';
import { useQuizId } from '../../hooks/use-quiz-id';
import { CanvasLayout } from '../layout/canvas-layout';
import { CanvasSection } from '../ui/canvas-section';
import { SectionHeader } from '../ui/section-header';
import { LeadScoringSettings } from './lead-scoring-settings';

function EmptyConnections() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>No connections found</EmptyTitle>
        <EmptyDescription>
          Connect your business profile to your social media accounts to start receiving leads.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="default">
          <Link to={'/settings/integrations'}>Connect accounts</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function CRMRows({
  connections,
}: {
  connections: FunctionReturnType<typeof api.oauth.queries.getOAuthConnectionsForProfile>;
}) {
  const quizId = useQuizId();
  const quizMeta = useQuery(api.quizzes.queries.getQuizMeta, { quizId });
  const updateQuizSync = useMutation(api.quizzes.mutations.updateQuizSyncSettings);

  if (!connections.length) {
    return null;
  }

  const hubspotConnection = connections.find(conn => conn.provider === 'hubspot');
  const pipedriveConnection = connections.find(conn => conn.provider === 'pipedrive');
  const hubspotOn = quizMeta?.sync?.hubspot?.enabled;
  const pipedriveOn = quizMeta?.sync?.pipedrive?.enabled;

  return (
    <ItemGroup>
      {hubspotConnection && (
        <Item variant="outline" size="sm">
          <ItemMedia variant="icon" className="w-10 h-10 bg-transparent rounded-full">
            <img src={hubspotLogo} alt="HubSpot" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>HubSpot</ItemTitle>
          </ItemContent>
          <ItemActions className="flex gap-2 items-centers">
            <Label htmlFor="hubspot-sync-switch" className="text-sm text-muted-foreground">
              Auto-sync new leads
            </Label>
            <Switch
              id="hubspot-sync-switch"
              checked={hubspotOn}
              onCheckedChange={async () => {
                const result = await updateQuizSync({
                  quizId,
                  sync: {
                    hubspot: {
                      enabled: !hubspotOn,
                    },
                  },
                });
                if (!result.ok) {
                  toast.error('Failed to update sync settings');
                }
              }}
            />
          </ItemActions>
        </Item>
      )}

      {pipedriveConnection && (
        <Item variant="outline" size="sm">
          <ItemMedia variant="icon" className="w-10 h-10 bg-transparent rounded-full">
            <img src={pipedriveLogo} alt="Pipedrive" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Pipedrive</ItemTitle>
          </ItemContent>
          <ItemActions className="flex gap-2 items-center">
            <Label htmlFor="pipedrive-sync-switch" className="text-sm text-muted-foreground">
              Auto-sync new leads
            </Label>
            <Switch
              id="pipedrive-sync-switch"
              checked={pipedriveOn}
              onCheckedChange={async () => {
                const result = await updateQuizSync({
                  quizId,
                  sync: {
                    pipedrive: {
                      enabled: !pipedriveOn,
                    },
                  },
                });
                if (!result.ok) {
                  toast.error('Failed to update sync settings');
                }
              }}
            />
          </ItemActions>
        </Item>
      )}
    </ItemGroup>
  );
}

export default function LeadsCanvas() {
  const { activeBusinessProfileId } = useAuthState();
  const connections = useQuery(
    api.oauth.queries.getOAuthConnectionsForProfile,
    activeBusinessProfileId
      ? {
          businessProfileId: activeBusinessProfileId,
        }
      : 'skip'
  );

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
          title="CRM Sync"
          actions={
            connections?.length ? (
              <Link to="/settings/integrations" aria-label="Open integrations">
                <Button variant="default" size="sm" className="gap-2">
                  <Link2 className="h-4 w-4" /> Manage Integrations
                </Button>
              </Link>
            ) : null
          }
        >
          {connections?.length ? <CRMRows connections={connections} /> : <EmptyConnections />}
          <div className="text-sm text-muted-foreground py-2">
            Sync options apply immediately to all future respondants
          </div>
        </CanvasSection>
      </section>
    </CanvasLayout>
  );
}
