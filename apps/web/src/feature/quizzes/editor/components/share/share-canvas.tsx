import { api } from '@aery/backend/_generated/api';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { Card } from '@aery/ui/components/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { Input } from '@aery/ui/components/input';
import { toast } from '@aery/ui/components/sonner';
import { Switch } from '@aery/ui/components/switch';
import { useQuery } from 'convex/react';
import {
  Check,
  Code,
  Copy,
  Globe,
  LogOut,
  MousePointerClick,
  PanelRight,
  Share2,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useQuizId } from '@/feature/quizzes/editor/hooks/use-quiz-id';
import { CanvasLayout } from '../layout/canvas-layout';
import { SectionHeader } from '../ui/section-header';

type DeploymentVariant = 'hosted' | 'inline' | 'exit-intent' | 'button' | 'sidebar';

const VARIANTS: Array<{
  id: DeploymentVariant;
  icon: typeof Globe;
  title: string;
  description: string;
  comingSoon?: boolean;
}> = [
  {
    id: 'hosted',
    icon: Globe,
    title: 'Hosted Page',
    description: 'Direct link to your quiz',
  },
  {
    id: 'inline',
    icon: Code,
    title: 'Inline Embed',
    description: 'Embed in your website',
  },
  {
    id: 'exit-intent',
    icon: LogOut,
    title: 'Exit Intent',
    description: 'Show quiz when visitors are about to leave',
  },
  {
    id: 'button',
    icon: MousePointerClick,
    title: 'Button',
    description: 'Opens quiz in a modal',
    comingSoon: true,
  },
  {
    id: 'sidebar',
    icon: PanelRight,
    title: 'Sidebar',
    description: 'Slides in from the edge',
    comingSoon: true,
  },
];

const EMBED_CDN_URL = import.meta.env.VITE_EMBED_CDN_URL ?? 'https://cdn.tryaery.com';

export default function ShareCanvas() {
  const quizId = useQuizId();
  const quizMeta = useQuery(api.quizzes.queries.getQuizMeta, { quizId });

  const [enabled, setEnabled] = useState<Record<DeploymentVariant, boolean>>({
    hosted: true,
    inline: true,
    'exit-intent': true,
    button: false,
    sidebar: false,
  });
  const [embedDialogOpen, setEmbedDialogOpen] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);

  const toggleVariant = (id: DeploymentVariant) => {
    setEnabled(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const runtimeUrl = useMemo(() => {
    const base = import.meta.env?.VITE_RUNTIME_URL;
    const resolvedBase =
      typeof base === 'string' && base.length > 0 ? base : 'http://localhost:5174';
    const slug = quizMeta?.slug ?? '';
    return `${resolvedBase.replace(/\/$/, '')}/q/${slug}`;
  }, [quizMeta?.slug]);

  const embedScriptUrl = useMemo(() => {
    return `${EMBED_CDN_URL}/embed/v1-${__EMBED_HASH__}.js`;
  }, []);

  const embedCode = useMemo(() => {
    const slug = quizMeta?.slug ?? '';
    return `<div class="aery-embed" data-aery-slug="${slug}" style="height: 600px"></div>
<script async src="${embedScriptUrl}"></script>`;
  }, [quizMeta?.slug, embedScriptUrl]);

  const exitIntentEmbedCode = useMemo(() => {
    const slug = quizMeta?.slug ?? '';
    return `<div class="aery-embed" data-aery-slug="${slug}" data-aery-mode="exit-intent"></div>
<script async src="${embedScriptUrl}"></script>`;
  }, [quizMeta?.slug, embedScriptUrl]);

  const [exitIntentDialogOpen, setExitIntentDialogOpen] = useState(false);
  const [exitIntentCopied, setExitIntentCopied] = useState(false);

  const handleCopyExitIntentCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(exitIntentEmbedCode);
      setExitIntentCopied(true);
      toast.success('Embed code copied');
      setTimeout(() => setExitIntentCopied(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  }, [exitIntentEmbedCode]);

  const exitIntentCodePreview = useMemo(() => {
    const slug = quizMeta?.slug ?? '';
    return `<div class="aery-embed" data-aery-slug="${slug}" data-aery-mode="exit-intent" ...`;
  }, [quizMeta?.slug]);

  const embedCodePreview = useMemo(() => {
    const slug = quizMeta?.slug ?? '';
    return `<div class="aery-embed" data-aery-slug="${slug}" ...`;
  }, [quizMeta?.slug]);

  const handleCopyUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(runtimeUrl);
      toast.success('Link copied');
    } catch {
      toast.error('Failed to copy');
    }
  }, [runtimeUrl]);

  const handleCopyEmbedCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(embedCode);
      setEmbedCopied(true);
      toast.success('Embed code copied');
      setTimeout(() => setEmbedCopied(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  }, [embedCode]);

  return (
    <CanvasLayout>
      <section className="flex h-full flex-1 flex-col">
        <SectionHeader
          icon={Share2}
          pillLabel="Share"
          title="Share Your Quiz"
          subtitle="Choose how visitors access your quiz"
        />

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {VARIANTS.map(variant => {
            const Icon = variant.icon;
            const isEnabled = enabled[variant.id];
            const isComingSoon = variant.comingSoon ?? false;

            return (
              <Card
                key={variant.id}
                className={`flex flex-col gap-4 p-5 transition-colors ${
                  isComingSoon
                    ? 'border-slate-200 bg-slate-50/50 opacity-60'
                    : isEnabled
                      ? 'border-indigo-200 bg-indigo-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                        isComingSoon
                          ? 'bg-slate-100 text-slate-400'
                          : isEnabled
                            ? 'bg-indigo-100 text-indigo-600'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <h3 className="font-medium text-slate-900">{variant.title}</h3>
                        {isComingSoon && (
                          <Badge variant="outline" className="text-xs text-slate-400">
                            Coming Soon
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-slate-500">{variant.description}</p>
                    </div>
                  </div>

                  <Switch
                    checked={isEnabled}
                    onCheckedChange={() => toggleVariant(variant.id)}
                    disabled={isComingSoon}
                  />
                </div>

                {/* Hosted Page URL */}
                {variant.id === 'hosted' && isEnabled && quizMeta?.slug && (
                  <div className="flex items-center gap-2">
                    <Input readOnly value={runtimeUrl} className="text-sm" />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyUrl}
                      aria-label="Copy link"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {/* Exit Intent Embed Code */}
                {variant.id === 'exit-intent' && isEnabled && quizMeta?.slug && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExitIntentDialogOpen(true)}
                      className="flex-1 cursor-pointer truncate rounded-md border border-border bg-muted px-3 py-2 text-left font-mono text-xs text-muted-foreground hover:border-primary/30 hover:bg-accent"
                    >
                      {exitIntentCodePreview}
                    </button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyExitIntentCode}
                      aria-label="Copy embed code"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {/* Inline Embed Code */}
                {variant.id === 'inline' && isEnabled && quizMeta?.slug && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEmbedDialogOpen(true)}
                      className="flex-1 cursor-pointer truncate rounded-md border border-border bg-muted px-3 py-2 text-left font-mono text-xs text-muted-foreground hover:border-primary/30 hover:bg-accent"
                    >
                      {embedCodePreview}
                    </button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyEmbedCode}
                      aria-label="Copy embed code"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Embed Code Dialog */}
      <Dialog open={embedDialogOpen} onOpenChange={setEmbedDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Embed Code</DialogTitle>
            <DialogDescription>
              Copy and paste this code into your website where you want the quiz to appear.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="relative">
              <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-border bg-foreground p-4 pr-16 text-sm text-background">
                <code>{embedCode}</code>
              </pre>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyEmbedCode}
                className="absolute top-2 right-2"
              >
                {embedCopied ? (
                  <>
                    <Check className="mr-1 h-4 w-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="mr-1 h-4 w-4" />
                    Copy
                  </>
                )}
              </Button>
            </div>

            <div className="rounded-lg border border-border bg-muted p-3 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">How to use</p>
              <ol className="mt-1 list-inside list-decimal space-y-1">
                <li>Paste both the div and script tags into your HTML</li>
                <li>
                  Adjust the <code className="rounded bg-accent px-1">height</code> value as needed
                  (e.g., 600px, 100vh)
                </li>
                <li>The quiz will load automatically when the page loads</li>
              </ol>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {/* Exit Intent Embed Code Dialog */}
      <Dialog open={exitIntentDialogOpen} onOpenChange={setExitIntentDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Exit Intent Embed Code</DialogTitle>
            <DialogDescription>
              Copy and paste this code into your website. The quiz will appear when visitors are
              about to leave.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="relative">
              <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-border bg-foreground p-4 pr-16 text-sm text-background">
                <code>{exitIntentEmbedCode}</code>
              </pre>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyExitIntentCode}
                className="absolute top-2 right-2"
              >
                {exitIntentCopied ? (
                  <>
                    <Check className="mr-1 h-4 w-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="mr-1 h-4 w-4" />
                    Copy
                  </>
                )}
              </Button>
            </div>

            <div className="rounded-lg border border-border bg-muted p-3 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">How to use</p>
              <ol className="mt-1 list-inside list-decimal space-y-1">
                <li>Paste both the div and script tags into your HTML</li>
                <li>The modal will appear when visitors move to leave the page</li>
                <li>A 5-day cooldown prevents repeat triggers per visitor</li>
              </ol>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </CanvasLayout>
  );
}
