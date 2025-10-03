import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { Button } from '@aery/ui/components/button';
import { Link } from 'react-router';
import { ProfilesList } from '@/feature/profiles/components/profiles-list';

export default function ProfilesPage() {
  return (
    <UniversalMainPadding>
      <div className="mb-6 flex items-end justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Profiles</h1>
          <p className="text-muted-foreground text-sm">
            Manage your business profiles
          </p>
        </div>
        <Button size="sm" asChild>
          <Link to="/profiles/new">New Profile</Link>
        </Button>
      </div>

      <div>
        <ProfilesList />
      </div>
    </UniversalMainPadding>
  );
}
