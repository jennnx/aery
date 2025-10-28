import { Button } from '@aery/ui/components/button';
import { Link } from 'react-router';
import { Container } from '@/components/common/container';

export default function NotFoundPage() {
  return (
    <Container
      fullWidth={true}
      withPadding={false}
      className="flex h-screen items-center justify-center"
    >
      <div className="mx-auto w-full max-w-xl px-4 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
        <p className="text-muted-foreground mt-2">The page you’re looking for doesn’t exist.</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button asChild={true} variant="default">
            <Link to="/">Go home</Link>
          </Button>
        </div>
      </div>
    </Container>
  );
}
