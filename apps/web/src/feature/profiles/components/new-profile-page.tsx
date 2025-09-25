import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { useNavigate } from 'react-router';
import { useState } from 'react';

export default function NewProfilePage() {
  const navigate = useNavigate();
  const createProfile = useMutation(
    api.businessProfiles.mutations.createBusinessProfile
  );
  const [name, setName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setIsSubmitting(true);
      const id = await createProfile({
        name,
        websiteUrl,
        startProfiling: false,
      });
      navigate(`/profiles/${id}`);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <UniversalMainPadding>
      <div>
        <h1 className="text-xl font-semibold">New Profile</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Create a business profile to use across your quizzes.
        </p>
        <form onSubmit={onSubmit} className="mt-6 max-w-lg space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Acme Inc."
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Website (optional)</label>
            <Input
              value={websiteUrl}
              onChange={e => setWebsiteUrl(e.target.value)}
              placeholder="https://example.com"
              type="url"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={!name.trim() || isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create Profile'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </UniversalMainPadding>
  );
}
