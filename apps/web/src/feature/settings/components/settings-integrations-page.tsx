import { api } from '@aery/backend/_generated/api';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@aery/ui/components/item';
import { toast } from '@aery/ui/components/sonner';
import { useMutation, useQuery } from 'convex/react';
import { CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import hubspotLogo from '@/assets/hubspot.webp';
import pipedriveLogo from '@/assets/pipedrive.webp';
import SettingsSection from '@/feature/settings/components/settings-section';
import { useAuthState } from '@/hooks/use-auth-state';

export default function SettingsIntegrationsPage() {
  const { activeBusinessProfile, activeBusinessProfileId } = useAuthState();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isConnecting, setIsConnecting] = useState(false);

  const startOAuthFlow = useMutation(api.oauth.mutations.startOAuthFlow);

  const connections = useQuery(
    api.oauth.queries.getOAuthConnectionsForProfile,
    activeBusinessProfileId ? { businessProfileId: activeBusinessProfileId } : 'skip'
  );

  const hubspotConnection = connections?.find(conn => conn.provider === 'hubspot');
  const pipedriveConnection = connections?.find(conn => conn.provider === 'pipedrive');

  // Helper to clear a search param
  const clearSearchParam = useCallback(
    (key: string) => {
      setSearchParams(params => {
        params.delete(key);
        return params;
      });
    },
    [setSearchParams]
  );

  // Handle OAuth callback success/error
  useEffect(() => {
    const connected = searchParams.get('connected');
    const error = searchParams.get('error');

    if (connected === 'hubspot') {
      toast.success('HubSpot connected successfully');
      clearSearchParam('connected');
    } else if (connected === 'pipedrive') {
      toast.success('Pipedrive connected successfully');
      clearSearchParam('connected');
    } else if (error === 'oauth_failed') {
      toast.error('Failed to connect. Please try again.');
      clearSearchParam('error');
    }
  }, [searchParams, clearSearchParam]);

  // Handle OAuth connection
  const handleConnect = async (provider: 'hubspot' | 'pipedrive') => {
    if (!activeBusinessProfileId) return;

    try {
      setIsConnecting(true);

      // Call mutation to start OAuth flow
      const result = await startOAuthFlow({
        provider,
        businessProfileId: activeBusinessProfileId,
      });

      // Navigate to authorization page
      window.location.href = result.authUrl;
    } catch (error) {
      console.error('OAuth connection error:', error);
      toast.error(
        `Failed to connect to ${provider === 'hubspot' ? 'HubSpot' : 'Pipedrive'}. Please try again.`
      );
      setIsConnecting(false);
    }
  };

  if (!activeBusinessProfile) {
    return (
      <div className="text-muted-foreground text-sm">
        No active business profile. Please select or create a profile first.
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      <SettingsSection title="Integrations" description="Connect your CRM to sync leads.">
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Showing connections for {activeBusinessProfile.name}
          </p>

          <ItemGroup>
            {/* HubSpot */}
            <Item variant="outline" size="sm">
              <ItemMedia variant="image" className="w-10 h-10">
                <img src={hubspotLogo} alt="HubSpot" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>HubSpot</ItemTitle>
              </ItemContent>
              {connections !== undefined ? (
                <ItemActions>
                  {hubspotConnection ? (
                    <Badge variant="secondary" className="gap-1.5 h-8">
                      <CheckCircle2 className="h-4 w-4" />
                      Connected
                    </Badge>
                  ) : (
                    <Button
                      onClick={() => handleConnect('hubspot')}
                      disabled={!activeBusinessProfileId || isConnecting}
                    >
                      {isConnecting ? 'Connecting...' : 'Connect'}
                    </Button>
                  )}
                </ItemActions>
              ) : null}
            </Item>

            {/* Pipedrive */}
            <Item variant="outline" size="sm">
              <ItemMedia variant="image" className="w-10 h-10">
                <img src={pipedriveLogo} alt="Pipedrive" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>Pipedrive</ItemTitle>
              </ItemContent>
              {connections !== undefined ? (
                <ItemActions>
                  {pipedriveConnection ? (
                    <Badge variant="secondary" className="gap-1.5 h-8">
                      <CheckCircle2 className="h-4 w-4" />
                      Connected
                    </Badge>
                  ) : (
                    <Button
                      onClick={() => handleConnect('pipedrive')}
                      disabled={!activeBusinessProfileId || isConnecting}
                    >
                      {isConnecting ? 'Connecting...' : 'Connect'}
                    </Button>
                  )}
                </ItemActions>
              ) : null}
            </Item>
          </ItemGroup>
        </div>
      </SettingsSection>
    </div>
  );
}
