import { api } from '@aery/backend/_generated/api';
import { Alert, AlertDescription, AlertTitle } from '@aery/ui/components/alert';
import { Button } from '@aery/ui/components/button';
import { Loader } from '@aery/ui/components/loader';
import { useQuery } from 'convex/react';
import { AlertCircle } from 'lucide-react';
import { Link } from 'react-router';
import { Container } from '@/components/common/container';
import { NewProfileChatContainer } from './new-profile-chat-container';

export default function NewProfilePage() {
  const canCreate = useQuery(api.billing.usage.domains.queries.canUserCreateNewProfile);

  // Loading state
  if (canCreate === undefined) {
    return (
      <Container
        className="flex h-full flex-col items-center justify-center pt-8"
        fullWidth={true}
        withPadding={false}
      >
        <Loader variant="loading-dots" text="Checking credits" />
      </Container>
    );
  }

  // Insufficient credits - show alert
  if (!canCreate.canPerform) {
    return (
      <Container
        className="flex h-full flex-col items-center justify-center pt-8"
        fullWidth={true}
        withPadding={false}
      >
        <div className="max-w-2xl w-full px-4">
          <Alert variant="default" className="border-2">
            <AlertCircle className="h-5 w-5" />
            <AlertTitle className="text-lg font-semibold">Insufficient Credits</AlertTitle>
            <AlertDescription className="mt-3 space-y-4">
              <p>{canCreate.message}</p>
              <Button asChild={true} variant="default" className="w-full sm:w-auto">
                <Link to="/settings/billing">Upgrade Your Plan</Link>
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      </Container>
    );
  }

  // User has credits - show the chat
  return (
    <Container className="flex h-full flex-col pt-8" fullWidth={true} withPadding={false}>
      <div className="h-full flex-1">
        <NewProfileChatContainer />
      </div>
    </Container>
  );
}
