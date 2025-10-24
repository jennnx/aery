import { useParams, Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@aery/ui/components/button';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';

export default function LeadDetail() {
  const { leadId } = useParams<{ leadId: string }>();

  return (
    <UniversalMainPadding>
      <div className="space-y-6">
        {/* Back button */}
        <div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/leads">
              <ArrowLeft className="mr-2 size-4" />
              Back to Leads
            </Link>
          </Button>
        </div>

        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold">Lead Detail</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Lead ID: <code className="rounded bg-muted px-1 py-0.5">{leadId}</code>
          </p>
        </div>

        {/* Placeholder content */}
        <div className="rounded-lg border border-dashed border-muted-foreground/25 p-8">
          <div className="flex flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <p className="text-lg font-medium">Lead detail page coming soon</p>
            <p className="text-sm">
              This page will display full lead information including:
            </p>
            <ul className="mt-2 text-left text-sm">
              <li>• Complete PII details</li>
              <li>• Quiz responses and answers</li>
              <li>• Personalized result generated</li>
              <li>• Lead score and notes</li>
              <li>• Submission timestamp</li>
              <li>• CRM sync status</li>
            </ul>
          </div>
        </div>
      </div>
    </UniversalMainPadding>
  );
}
