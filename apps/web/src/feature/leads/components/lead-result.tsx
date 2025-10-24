import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { ResultsScreen } from '@aery/quiz-ui/components/results-screen';
import { DEFAULT_QUIZ_THEME } from '@aery/types';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { useAction, useQuery } from 'convex/react';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useStorageUrl } from '@/hooks/use-storage-url';

export default function LeadResult() {
  const { leadId } = useParams<{ leadId: string }>();

  const resultData = useQuery(
    api.leads.queries.getLeadResultById,
    leadId ? { leadId: leadId as Id<'leads'> } : 'skip'
  );

  const businessLogoStorageId = resultData?.businessLogoImageStorageId
    ? (resultData.businessLogoImageStorageId as Id<'_storage'>)
    : null;
  const businessLogoUrl = useStorageUrl(businessLogoStorageId);

  const compileMdx = useAction(api.leads.actions.compileMdxForResult);
  const [compiledCode, setCompiledCode] = useState<string | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const lastCompiledMdx = useRef<string | null>(null);

  // Compile MDX to code when markdown result is available
  useEffect(() => {
    const mdx = resultData?.submission?.markdownResult;
    if (!mdx) {
      setCompiledCode(null);
      lastCompiledMdx.current = null;
      return;
    }

    // Skip if already compiled this content
    if (lastCompiledMdx.current === mdx) {
      return;
    }

    lastCompiledMdx.current = mdx;
    setIsCompiling(true);
    compileMdx({ markdownContent: mdx })
      .then(result => {
        setCompiledCode(result.code);
      })
      .catch((error: unknown) => {
        console.error('Failed to compile MDX:', error);
        setCompiledCode(null);
      })
      .finally(() => {
        setIsCompiling(false);
      });
  }, [resultData?.submission?.markdownResult, compileMdx]);

  if (resultData === undefined || isCompiling) {
    return (
      <div className="flex min-h-screen flex-col bg-slate-100/80">
        <HeaderBar quizTitle="Loading..." leadId={leadId} />
        <main className="flex h-full min-h-0 flex-1 items-center justify-center">
          <span className="text-sm text-slate-500">Loading result…</span>
        </main>
      </div>
    );
  }

  if (resultData === null) {
    return (
      <div className="flex min-h-screen flex-col bg-slate-100/80">
        <HeaderBar quizTitle="Not found" leadId={leadId} />
        <main className="flex h-full min-h-0 flex-1 items-center justify-center">
          <div className="max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg">
            <h1 className="text-xl font-semibold text-slate-900">Result not found</h1>
            <p className="text-sm text-slate-600">
              This lead's result could not be loaded. It may have been deleted or you may not have
              permission to view it.
            </p>
            <Link to={`/leads/${leadId}`}>
              <Button variant="outline">
                <ArrowLeft className="mr-2 size-4" />
                Back to lead
              </Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const theme = (resultData.theme as typeof DEFAULT_QUIZ_THEME | null) ?? DEFAULT_QUIZ_THEME;
  const businessLogoPlacement =
    (resultData.businessLogoPlacement as 'top-left' | 'top-right' | undefined) ?? 'top-left';
  const displayAeryLogo = resultData.displayAeryLogo ?? true;

  return (
    <div className="flex h-screen min-h-screen flex-col bg-slate-100/80">
      <HeaderBar quizTitle={resultData.quiz.title} leadId={leadId} />
      <main className="relative h-full min-h-0 flex-1">
        <div className="h-full w-full">
          <ResultsScreen
            theme={theme}
            businessLogoUrl={businessLogoUrl ?? undefined}
            businessLogoPlacement={businessLogoPlacement}
            displayAeryLogo={displayAeryLogo}
            code={compiledCode ?? undefined}
            isLoading={!compiledCode}
          />
        </div>
      </main>
    </div>
  );
}

function HeaderBar({ quizTitle, leadId }: { quizTitle: string; leadId: string | undefined }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-6 py-4 shadow-sm backdrop-blur">
      <div className="flex flex-wrap items-center gap-3">
        <Link to={`/leads/${leadId}`} aria-label="Back to lead detail">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 size-4" />
            Back to lead
          </Button>
        </Link>
        <div className="hidden h-4 w-px bg-slate-200 sm:block" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-800">{quizTitle}</p>
          <p className="text-xs text-slate-500">Lead result replay</p>
        </div>
      </div>
      <Badge variant="outline" className="border-blue-300 bg-blue-50 text-blue-700">
        Replay
      </Badge>
    </header>
  );
}
