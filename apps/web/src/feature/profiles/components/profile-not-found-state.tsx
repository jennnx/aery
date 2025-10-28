import {
  Card,
} from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Link } from 'react-router';

export function ProfileNotFoundState() {
  return (
    <Card className="bg-background/60 border-border/60 border p-10 text-center shadow-sm">
      <div className="space-y-4">
        <p className="text-lg font-semibold">Profile not found</p>
        <p className="text-muted-foreground text-sm">
          The profile you're looking for may have been removed or you no longer have access.
        </p>
        <div>
          <Button asChild={true}>
            <Link to="/profiles">Back to profiles</Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
