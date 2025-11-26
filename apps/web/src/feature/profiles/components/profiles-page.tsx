import { Button } from '@aery/ui/components/button';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { ProfilesList } from '@/feature/profiles/components/profiles-list';

export default function ProfilesPage() {
  return (
    <UniversalMainPadding>
      <div className="mb-6 flex items-end justify-between pt-3 lg:pt-4">
        <h1 className="text-2xl font-semibold tracking-tight">Profiles</h1>
        <Link to="/profiles/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            New Profile
          </Button>
        </Link>
      </div>

      <ProfilesList />
    </UniversalMainPadding>
  );
}
