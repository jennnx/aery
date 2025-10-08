import { getClaims, useAuth } from '@workos-inc/authkit-react';
import {
  UserProfile,
  UserSecurity,
  UserSessions,
  WorkOsWidgets,
} from '@workos-inc/widgets';
import { useEffect, useMemo, useState } from 'react';
import SettingsSection from '@/feature/settings/components/settings-section';

export default function SettingsProfilePage() {
  const { getAccessToken } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // getAccessToken does not accept AbortSignal; guard against setting state after unmount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const t = await getAccessToken();
        if (!cancelled) setToken(t);
      } catch {
        if (!cancelled) setError('Failed to load profile widgets');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken]);

  const sessionId = useMemo(() => {
    if (!token) return null;
    try {
      const claims = getClaims(token);
      return claims.sid as string;
    } catch {
      return null;
    }
  }, [token]);

  if (isLoading) {
    return <div className="text-muted-foreground text-sm">Loading…</div>;
  }

  if (error || !token) {
    return (
      <div className="text-destructive text-sm">
        {error ?? 'Unable to load required authorization token.'}
      </div>
    );
  }

  if (!sessionId) {
    return (
      <div className="text-destructive text-sm">
        Unable to determine current session id.
      </div>
    );
  }

  return (
    <WorkOsWidgets>
      <div className="grid gap-8">
        <SettingsSection
          title="Profile"
          description="View and edit your profile information and connected accounts."
        >
          <UserProfile authToken={token} />
        </SettingsSection>

        <SettingsSection
          title="Security"
          description="Change your password and manage MFA."
        >
          <UserSecurity authToken={token} />
        </SettingsSection>

        <SettingsSection
          title="Sessions"
          description="Review your active sessions and sign out of others."
        >
          <UserSessions authToken={token} currentSessionId={sessionId} />
        </SettingsSection>
      </div>
    </WorkOsWidgets>
  );
}
