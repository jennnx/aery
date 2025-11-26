import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { QuestionReleaseSchema, renderHumanReadableAnswer } from '@aery/types';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@aery/ui/components/card';
import { Skeleton } from '@aery/ui/components/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@aery/ui/components/tooltip';
import { useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { formatDateTime } from '@/feature/dashboard/lib/utils';
import { PII_FIELD_LABELS, type PIIField } from '@/lib/detect-pii-columns';
import { formatShortDuration } from '@/lib/format-duration';

const PII_FIELD_ORDER: PIIField[] = [
  'email',
  'fullName',
  'firstName',
  'lastName',
  'companyName',
  'phone',
  'address',
  'other',
];

function getQuestionTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    single: 'Multiple Choice (Single)',
    multi: 'Multiple Choice (Multi)',
    likert: 'Number Scale',
    text: 'Text',
    number: 'Number',
  };
  return labels[type] ?? 'Unknown';
}

export default function LeadDetail() {
  const { leadId } = useParams<{ leadId: string }>();

  const leadData = useQuery(
    api.leads.queries.getLeadById,
    leadId ? { leadId: leadId as Id<'leads'> } : 'skip'
  );

  // Prepare dependent queries unconditionally to satisfy hooks rules
  const quizIdForMeta = leadData?.quiz?._id;
  const quizMeta = useQuery(
    api.quizzes.queries.getQuizMeta,
    quizIdForMeta ? { quizId: quizIdForMeta } : 'skip'
  );
  const connections = useQuery(
    api.oauth.queries.getOAuthConnectionsForProfile,
    quizMeta ? { businessProfileId: quizMeta.businessProfileId } : 'skip'
  );

  if (leadData === undefined) {
    return (
      <div className="min-h-full bg-gradient-to-b from-muted/30 via-background to-background">
        <UniversalMainPadding>
          <div className="mx-auto max-w-5xl space-y-6">
            <LeadDetailSkeleton />
          </div>
        </UniversalMainPadding>
      </div>
    );
  }

  if (leadData === null) {
    return (
      <div className="min-h-full bg-gradient-to-b from-muted/30 via-background to-background">
        <UniversalMainPadding>
          <div className="mx-auto max-w-5xl space-y-6">
            <div>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/leads">
                  <ArrowLeft className="mr-2 size-4" />
                  Back to Leads
                </Link>
              </Button>
            </div>
            <Card className="border-border/50 bg-card/80 shadow-sm">
              <CardContent className="p-12 text-center">
                <p className="text-muted-foreground">Lead not found</p>
              </CardContent>
            </Card>
          </div>
        </UniversalMainPadding>
      </div>
    );
  }

  const { lead, submission, quiz, questions } = leadData;
  const durationMs = (submission as { durationMs?: number | null }).durationMs ?? null;
  const resultGenerationMs =
    (submission as { resultGenerationMs?: number | null }).resultGenerationMs ?? null;
  const sessionMeta = (
    submission as {
      sessionMeta?: {
        utm?: {
          source?: string;
          medium?: string;
          campaign?: string;
          content?: string;
          term?: string;
        } | null;
        referrer?: string | null;
        embedHost?: string | null;
        userAgent?: string | null;
      } | null;
    }
  ).sessionMeta;

  // Use shared duration formatter

  // Detect non-empty PII fields
  const piiFields = PII_FIELD_ORDER.filter(field => {
    const value = lead.pii[field];
    return value && typeof value === 'string' && value.trim().length > 0;
  });

  // Parse questions for Q&A display with fallback IDs
  const questionsData = questions.map((q, idx) => ({
    parsed: QuestionReleaseSchema.safeParse(q),
    fallbackKey: `question-${idx}`,
    id: (q as { id?: string })?.id ?? `question-${idx}`,
  }));

  // Derive CRM connection presence
  const hasHubspotConnection = Boolean(connections?.some(conn => conn.provider === 'hubspot'));
  const hasPipedriveConnection = Boolean(connections?.some(conn => conn.provider === 'pipedrive'));

  // Access sync envelope (added on backend) with a safe cast for forward-compat
  type CRMSync = {
    status: 'ok' | 'error' | 'pending';
    contactId?: string;
    personId?: string;
    companyId?: string | null;
    organizationId?: string | null;
    lastSyncAt?: number;
    lastError?: string;
  };
  type LeadById = FunctionReturnType<typeof api.leads.queries.getLeadById>;
  type LeadForSync = Pick<NonNullable<LeadById>['lead'], '_id' | 'pii'> & {
    sync?: { hubspot?: CRMSync; pipedrive?: CRMSync };
  };
  const leadWithSync = lead as LeadForSync;
  const hubspotSync: CRMSync | null = leadWithSync.sync?.hubspot ?? null;
  const pipedriveSync: CRMSync | null = leadWithSync.sync?.pipedrive ?? null;

  function renderSyncBadges() {
    const email = (lead.pii?.email || '').trim();
    const badges = [];

    // HubSpot badge
    if (hasHubspotConnection) {
      if (hubspotSync?.status === 'ok') {
        const ts = hubspotSync?.lastSyncAt;
        const when = ts ? formatDateTime(ts) : 'unknown time';
        badges.push(
          <Tooltip key="hubspot">
            <TooltipTrigger asChild={true}>
              <Badge variant="secondary">Synced to HubSpot</Badge>
            </TooltipTrigger>
            <TooltipContent>Synced on {when}</TooltipContent>
          </Tooltip>
        );
      } else if (hubspotSync?.status === 'error') {
        const ts = hubspotSync?.lastSyncAt as number | undefined;
        const when = ts ? formatDateTime(ts) : 'unknown time';
        badges.push(
          <Tooltip key="hubspot">
            <TooltipTrigger asChild={true}>
              <Badge variant="destructive">HubSpot sync error</Badge>
            </TooltipTrigger>
            <TooltipContent>Sync failed on {when}</TooltipContent>
          </Tooltip>
        );
      } else {
        const reason = !email ? 'Missing email' : 'Not synced yet';
        badges.push(
          <Tooltip key="hubspot">
            <TooltipTrigger asChild={true}>
              <Badge variant="outline">Not synced to HubSpot</Badge>
            </TooltipTrigger>
            <TooltipContent>{reason}</TooltipContent>
          </Tooltip>
        );
      }
    }

    // Pipedrive badge
    if (hasPipedriveConnection) {
      if (pipedriveSync?.status === 'ok') {
        const ts = pipedriveSync?.lastSyncAt;
        const when = ts ? formatDateTime(ts) : 'unknown time';
        badges.push(
          <Tooltip key="pipedrive">
            <TooltipTrigger asChild={true}>
              <Badge variant="secondary">Synced to Pipedrive</Badge>
            </TooltipTrigger>
            <TooltipContent>Synced on {when}</TooltipContent>
          </Tooltip>
        );
      } else if (pipedriveSync?.status === 'error') {
        const ts = pipedriveSync?.lastSyncAt as number | undefined;
        const when = ts ? formatDateTime(ts) : 'unknown time';
        badges.push(
          <Tooltip key="pipedrive">
            <TooltipTrigger asChild={true}>
              <Badge variant="destructive">Pipedrive sync error</Badge>
            </TooltipTrigger>
            <TooltipContent>Sync failed on {when}</TooltipContent>
          </Tooltip>
        );
      } else {
        const reason = !email ? 'Missing email' : 'Not synced yet';
        badges.push(
          <Tooltip key="pipedrive">
            <TooltipTrigger asChild={true}>
              <Badge variant="outline">Not synced to Pipedrive</Badge>
            </TooltipTrigger>
            <TooltipContent>{reason}</TooltipContent>
          </Tooltip>
        );
      }
    }

    // If no CRM connections, show generic not synced badge
    if (badges.length === 0) {
      badges.push(
        <Tooltip key="none">
          <TooltipTrigger asChild={true}>
            <Badge variant="outline">Not synced</Badge>
          </TooltipTrigger>
          <TooltipContent>No CRM connection</TooltipContent>
        </Tooltip>
      );
    }

    return <div className="flex gap-2 flex-wrap">{badges}</div>;
  }

  return (
    <div className="min-h-full bg-gradient-to-b from-muted/30 via-background to-background">
      <UniversalMainPadding>
        <div className="mx-auto max-w-5xl space-y-8 pb-12 pt-3 lg:pt-4">
          {/* Back Button */}
          <div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/leads">
                <ArrowLeft className="mr-2 size-4" />
                Back to Leads
              </Link>
            </Button>
          </div>

          {/* Header */}
          <div className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight">Lead Detail</h1>
            <p className="text-sm text-muted-foreground">
              Submitted {formatDateTime(lead.createdAt)}
            </p>
          </div>

          {/* Quiz Context + Lead Score/Notes */}
          <Card className="border-border/50 bg-card/80 shadow-sm">
            <CardContent className="space-y-6 p-6">
              {/* Quiz Info */}
              <div className="space-y-2">
                <p className="text-xs font-medium tracking-wide text-muted-foreground">From quiz</p>
                <Link
                  to={`/quizzes/${quiz._id}`}
                  className="inline-flex items-center text-lg font-medium text-primary transition hover:underline"
                >
                  {quiz.title}
                </Link>
              </div>

              {/* Divider */}
              <div className="border-border/50 border-t" />

              {/* Lead Score and Notes */}
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">
                    Lead score
                  </p>
                  <div>
                    {typeof lead.leadScore === 'number' ? (
                      <Badge
                        variant={
                          lead.leadScore >= 7
                            ? 'default'
                            : lead.leadScore >= 4
                              ? 'secondary'
                              : 'outline'
                        }
                        className="text-base font-semibold"
                      >
                        {lead.leadScore}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-base font-semibold">
                        {lead.leadScore}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">
                    AI notes
                  </p>
                  <p className="text-sm leading-relaxed">
                    {lead.notes && lead.notes.trim().length > 0 ? lead.notes : '—'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* PII Section */}
          {piiFields.length > 0 && (
            <Card className="border-border/50 bg-card/80 shadow-sm">
              <CardHeader className="pb-4 flex flex-row items-center justify-between gap-4">
                <CardTitle className="text-base">Contact Information</CardTitle>
                {renderSyncBadges()}
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  {piiFields.map(field => (
                    <div key={field} className="space-y-1">
                      <p className="text-xs font-medium tracking-wide text-muted-foreground">
                        {PII_FIELD_LABELS[field]}
                      </p>
                      <p className="text-sm">{lead.pii[field]}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Metadata Section */}
          <Card className="border-border/50 bg-card/80 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-6 sm:grid-cols-3">
                <div className="space-y-2">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">
                    Quiz duration
                  </p>
                  <p className="text-sm leading-relaxed">{formatShortDuration(durationMs)}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">
                    Generation time
                  </p>
                  <p className="text-sm leading-relaxed">
                    {formatShortDuration(resultGenerationMs)}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">
                    Referrer
                  </p>
                  <p className="text-sm leading-relaxed">{sessionMeta?.referrer || '—'}</p>
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-3">
                <div className="space-y-2">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">Host</p>
                  <p className="text-sm leading-relaxed">{sessionMeta?.embedHost || '—'}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">UTM</p>
                  <div className="text-sm leading-relaxed">
                    {(['source', 'medium', 'campaign', 'content', 'term'] as const)
                      .map(k => ({ key: k, val: sessionMeta?.utm?.[k] }))
                      .filter(item => (item.val ?? '').toString().trim().length > 0)
                      .map(item => (
                        <div key={item.key} className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-2xs uppercase">
                            {item.key}
                          </Badge>
                          <span>{String(item.val)}</span>
                        </div>
                      ))}
                    {(!sessionMeta?.utm ||
                      !Object.values(sessionMeta.utm).some(
                        v => (v ?? '').toString().trim().length > 0
                      )) &&
                      '—'}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">
                    User agent
                  </p>
                  <p className="text-sm leading-relaxed break-words">
                    {(sessionMeta?.userAgent || '—').slice(0, 200)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quiz Replay */}
          <Card className="border-border/50 bg-card/80 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Quiz Answers</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {questionsData.map((item, index) => {
                if (!item.parsed.success) {
                  return (
                    <Card key={item.id} className="border-border/40 bg-muted/30">
                      <CardContent className="p-6">
                        <p className="text-sm text-muted-foreground">
                          Question {index + 1}: Unable to parse
                        </p>
                      </CardContent>
                    </Card>
                  );
                }

                const question = item.parsed.data;
                const answer = submission.answers[index];
                const answerText = renderHumanReadableAnswer(answer, question);

                return (
                  <Card key={question.id} className="border-border/40 bg-muted/30">
                    <CardContent className="space-y-5 p-6">
                      {/* Question Header */}
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="font-mono text-xs">
                          Q{index + 1}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {getQuestionTypeLabel(question.type)}
                        </Badge>
                      </div>

                      {/* Question Prompt */}
                      <p className="text-sm font-medium leading-relaxed text-muted-foreground">
                        {question.prompt}
                      </p>

                      {/* Answer */}
                      <div className="space-y-2">
                        <p className="text-xs font-medium tracking-wide text-muted-foreground">
                          Answer
                        </p>
                        <p className="text-base leading-relaxed">{answerText}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </CardContent>
          </Card>

          {/* View Result Button */}
          <div className="flex justify-end">
            <Button asChild>
              <Link to={`/leads/${leadId}/results`} className="gap-2">
                View AI Generated Results
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </UniversalMainPadding>
    </div>
  );
}

function LeadDetailSkeleton() {
  return (
    <>
      {/* Back Button Skeleton */}
      <Skeleton className="h-9 w-32" />

      {/* Header Skeleton */}
      <div className="space-y-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-5 w-48" />
      </div>

      {/* Quiz + Score Card Skeleton */}
      <Card className="border-border/50 bg-card/80 shadow-sm">
        <CardContent className="space-y-6 p-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-6 w-48" />
          </div>
          <div className="border-border/50 border-t" />
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* PII Card Skeleton */}
      <Card className="border-border/50 bg-card/80 shadow-sm">
        <CardHeader className="pb-4">
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="space-y-1">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-32" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quiz Replay Skeleton */}
      <Card className="border-border/50 bg-card/80 shadow-sm">
        <CardHeader className="pb-4">
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map(i => (
            <Card key={i} className="border-border/40 bg-muted/30">
              <CardContent className="space-y-3 p-4">
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-12" />
                  <Skeleton className="h-5 w-32" />
                </div>
                <Skeleton className="h-5 w-full" />
                <div className="space-y-1">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-5 w-3/4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </CardContent>
      </Card>

      {/* Button Skeleton */}
      <div className="flex justify-center">
        <Skeleton className="h-10 w-40" />
      </div>
    </>
  );
}
