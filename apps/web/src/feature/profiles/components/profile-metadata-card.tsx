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
    <Card className="bg-card/50 border-border/40 border shadow-sm h-full">
      <CardHeader>
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold">Details</CardTitle>
          <CardDescription>Key business information.</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-border/40 last:border-0 last:pb-0">
            <span className="text-muted-foreground font-medium">Status</span>
            <div className="flex items-center gap-2">
              <span
                className={`inline-block size-2 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-amber-500'}`}
              />
              <span className="font-medium">{isActive ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-border/40 last:border-0 last:pb-0">
            <span className="text-muted-foreground font-medium">Website</span>
            {websiteInfo ? (
              <a
                href={websiteInfo.href}
                target="_blank"
                rel="noreferrer"
                className="hover:text-primary font-medium transition-colors truncate text-right"
              >
                {websiteInfo.label}
              </a>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
