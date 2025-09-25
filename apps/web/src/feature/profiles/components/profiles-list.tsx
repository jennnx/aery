import { useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { Link } from 'react-router';

export function ProfilesList() {
  const profiles = useQuery(
    api.businessProfiles.queries.getBusinessProfiles,
    {}
  );

  if (!profiles) {
    return <div className="text-muted-foreground text-sm">Loading…</div>;
  }

  if (profiles.length === 0) {
    return (
      <div className="text-muted-foreground text-sm">No profiles yet.</div>
    );
  }

  return (
    <ul className="space-y-2">
      {profiles.map(p => (
        <li
          key={p._id}
          className="flex items-center justify-between rounded border p-3"
        >
          <div>
            <div className="font-medium">{p.name}</div>
            {p.websiteUrl ? (
              <div className="text-muted-foreground text-xs">
                {p.websiteUrl}
              </div>
            ) : null}
          </div>
          <Link
            className="text-blue-600 hover:underline"
            to={`/profiles/${p._id}`}
          >
            View
          </Link>
        </li>
      ))}
    </ul>
  );
}
