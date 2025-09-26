import SettingsSection from '@/feature/settings/components/settings-section';
import { Card } from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Badge } from '@aery/ui/components/badge';
import { Avatar, AvatarFallback } from '@aery/ui/components/avatar';
import { CheckCircle2, ExternalLink } from 'lucide-react';

type CrmId = 'salesforce' | 'hubspot' | 'pipedrive';

type IntegrationItem = {
  id: CrmId;
  name: string;
  description: string;
  brandColor: string;
  initials: string;
  connected: boolean;
};

const INTEGRATIONS: ReadonlyArray<IntegrationItem> = [
  {
    id: 'salesforce',
    name: 'Salesforce',
    description:
      'Sync new leads to Salesforce automatically and keep contact records up to date.',
    brandColor: '#00A1E0',
    initials: 'SF',
    connected: false,
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    description:
      'Push leads into HubSpot and enrich contacts for downstream workflows.',
    brandColor: '#FF5C35',
    initials: 'HS',
    connected: true,
  },
  {
    id: 'pipedrive',
    name: 'Pipedrive',
    description:
      'Create and update Pipedrive people and deals as new leads arrive.',
    brandColor: '#2BB774',
    initials: 'PD',
    connected: false,
  },
];

export default function SettingsIntegrationsPage() {
  return (
    <div className="grid gap-8">
      <SettingsSection
        title="Integrations"
        description={
          <>
            Connect your CRM to automatically capture new leads from Aery. You
            can manage settings any time. No logic yet — UI only.
          </>
        }
      >
        <div className="grid max-w-2xl gap-4">
          {INTEGRATIONS.map(integration => (
            <Card
              key={integration.id}
              className="flex items-start justify-between p-5"
            >
              <div className="flex min-w-0 items-start gap-4">
                <Avatar>
                  <AvatarFallback
                    className="text-card-foreground"
                    style={{ backgroundColor: integration.brandColor }}
                  >
                    {integration.initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="font-medium">{integration.name}</div>
                    {integration.connected ? (
                      <Badge variant="secondary" className="gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Connected
                      </Badge>
                    ) : null}
                  </div>
                  <div className="text-muted-foreground mt-1 text-sm">
                    {integration.description}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {integration.connected ? (
                  <>
                    <Button variant="outline">Manage</Button>
                    <Button variant="destructive">Disconnect</Button>
                  </>
                ) : (
                  <>
                    <Button>Connect</Button>
                    <Button variant="ghost">
                      Learn more
                      <ExternalLink className="ml-1 h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      </SettingsSection>
    </div>
  );
}
