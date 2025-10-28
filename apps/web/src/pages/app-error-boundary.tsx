import { Button } from '@aery/ui/components/button';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { Container } from '@/components/common/container';

export default function AppErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error)) {
    return (
      <Container
        fullWidth={true}
        withPadding={false}
        className="flex h-screen items-center justify-center"
      >
        <div className="mx-auto w-full max-w-xl px-4 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">
            {error.status} {error.statusText}
          </h1>
          {error.data && typeof error.data === 'string' && (
            <p className="text-muted-foreground mt-2">{error.data}</p>
          )}
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button asChild={true} variant="default">
              <Link to="/">Go home</Link>
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  const message = error instanceof Error ? error.message : 'An unexpected error occurred';

  return (
    <Container
      fullWidth={true}
      withPadding={false}
      className="flex h-full items-center justify-center"
    >
      <div className="mx-auto w-full max-w-xl px-4 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="text-muted-foreground mt-2">{message}</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button asChild={true} variant="default">
            <Link to="/">Go home</Link>
          </Button>
        </div>
      </div>
    </Container>
  );
}
