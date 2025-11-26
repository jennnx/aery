import { Button } from '@aery/ui/components/button';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { ProfilesList } from '@/feature/profiles/components/profiles-list';

export default function ProfilesPage() {
  return (
    <div className="min-h-full bg-background">
      <UniversalMainPadding>
        <div className="mb-12 flex items-end justify-between pt-8 lg:pt-12">
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Profiles</h1>
            <p className="text-muted-foreground text-lg">
              Manage your business profiles and settings.
            </p>
          </div>
          <Link to="/profiles/new">
            <Button className="h-10 gap-2 px-5 shadow-sm transition-all hover:shadow-md">
              <Plus className="h-4 w-4" />
              New Profile
            </Button>
          </Link>
        </div>

        <ProfilesList />
      </UniversalMainPadding>
    </div>
  );
}
