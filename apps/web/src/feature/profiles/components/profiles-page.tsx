import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { Button } from '@aery/ui/components/button';
import { Link } from 'react-router';
import { ProfilesList } from '@/feature/profiles/components/profiles-list';

export default function ProfilesPage() {
  return (
    <UniversalMainPadding>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Profiles</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Manage your business profiles.
          </p>
        </div>
        <Button asChild>
          <Link to="/profiles/new">New Profile</Link>
        </Button>
      </div>

      <div className="mt-6">
        <ProfilesList />
      </div>
    </UniversalMainPadding>
  );
}
