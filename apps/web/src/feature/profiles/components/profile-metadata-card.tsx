import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { formatWebsite } from '@/feature/profiles/utils/format-website';

interface ProfileMetadataCardProps {
  websiteUrl?: string;
  isActive: boolean;
}

export function ProfileMetadataCard({ websiteUrl, isActive }: ProfileMetadataCardProps) {
  const websiteInfo = formatWebsite(websiteUrl);

  return (
    <Card className="bg-background/60 border-border/60 border shadow-sm">
      <CardHeader>
        <CardTitle>Metadata</CardTitle>
        <CardDescription>Key details</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Status</span>
            <span className="inline-flex items-center gap-1">
              <span
                className={`inline-block size-1.5 rounded-full ${isActive ? 'bg-emerald-500/80' : 'bg-amber-500/80'}`}
              />
              {isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Website</span>
            {websiteInfo ? (
              <a
                href={websiteInfo.href}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground truncate text-right"
              >
                {websiteInfo.label}
              </a>
            ) : (
              <span>—</span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
