import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { Card } from '@aery/ui/components/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@aery/ui/components/collapsible';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { ImageUploader } from '@aery/ui/components/image-uploader';
import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import { toast } from '@aery/ui/components/sonner';
import { Switch } from '@aery/ui/components/switch';
import { Textarea } from '@aery/ui/components/textarea';
import { processImageForUpload } from '@aery/ui/lib/image-processing';
import { useMutation, useQuery } from 'convex/react';
import {
  Check,
  ChevronRight,
  Code,
  Copy,
  Eye,
  Globe,
  ImageIcon,
  LogOut,
  MousePointerClick,
  PanelRight,
  Settings,
  Share2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { z } from 'zod';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useQuizId } from '@/feature/quizzes/editor/hooks/use-quiz-id';
import { useStorageUrl } from '@/hooks/use-storage-url';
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

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ── Inline embed config ─────────────────────────────────────
interface InlineConfig {
  height: string;
  heightUnit: 'px' | 'vh';
}

const DEFAULT_INLINE_CONFIG: InlineConfig = {
  height: '600',
  heightUnit: 'px',
};

// ── Exit intent config ──────────────────────────────────────
interface ExitIntentConfig {
  width: string;
  widthUnit: 'px' | 'vw';
  delay: string;
  cooldown: string;
  showOnMobile: boolean;
}

const DEFAULT_EXIT_INTENT_CONFIG: ExitIntentConfig = {
  width: '900',
  widthUnit: 'px',
  delay: '10',
  cooldown: '5',
  showOnMobile: true,
};

// ── Teaser content defaults ────────────────────────────────
const DEFAULT_TEASER_CONFIG = {
  layout: 'text-only' as const,
  heading: 'Before you go\u2026',
  body: 'Take a quick quiz and get personalized results \u2014 it only takes a minute.',
  ctaText: 'Take the Quiz',
};

const StorageIdSchema = z.custom<Id<'_storage'>>(value => typeof value === 'string');

function TeaserTestPreview({
  teaserConfig,
  imageUrl,
  onClose,
}: {
  teaserConfig: { layout: string; heading: string; body: string; ctaText: string };
  imageUrl: string | null;
  onClose: () => void;
}) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: backdrop dismiss overlay
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={e => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div className="relative w-[90vw] max-w-[420px] rounded-xl bg-white p-8 shadow-xl animate-in fade-in zoom-in-95 duration-200">
        <button
          type="button"
          className="absolute top-3 right-3 rounded-md p-1 text-slate-400 hover:text-slate-600"
          onClick={onClose}
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {teaserConfig.layout === 'split' ? (
          <div className="flex gap-5">
            <div className="flex h-36 w-[40%] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-200">
              {imageUrl ? (
                <img src={imageUrl} alt="Teaser" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-8 w-8 text-slate-400" />
              )}
            </div>
            <div className="flex flex-1 flex-col justify-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">
                {teaserConfig.heading || '\u00A0'}
              </h2>
              <p className="text-sm leading-relaxed text-slate-500">
                {teaserConfig.body || '\u00A0'}
              </p>
              <button
                type="button"
                className="mt-2 self-start rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
                onClick={onClose}
              >
                {teaserConfig.ctaText || '\u00A0'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            <h2 className="text-xl font-semibold text-slate-900">
              {teaserConfig.heading || '\u00A0'}
            </h2>
            <p className="text-[15px] leading-relaxed text-slate-500">
              {teaserConfig.body || '\u00A0'}
            </p>
            <button
              type="button"
              className="mt-2 w-full rounded-lg bg-indigo-600 px-4 py-3 text-[15px] font-medium text-white hover:bg-indigo-700"
              onClick={onClose}
            >
              {teaserConfig.ctaText || '\u00A0'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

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

  const [inlineConfigOpen, setInlineConfigOpen] = useState(false);
  const [inlineConfig, setInlineConfig] = useState<InlineConfig>(DEFAULT_INLINE_CONFIG);
  const [inlineCopied, setInlineCopied] = useState(false);

  const [exitIntentConfigOpen, setExitIntentConfigOpen] = useState(false);
  const [exitIntentCopied, setExitIntentCopied] = useState(false);
  const [showTestPreview, setShowTestPreview] = useState(false);
  const [isUploadingTeaserImage, setIsUploadingTeaserImage] = useState(false);
  const [teaserImagePreviewUrl, setTeaserImagePreviewUrl] = useState<string | null>(null);

  const exitIntentTeaser = useQuizDraftStore(s => s.draft?.C?.exitIntentTeaser);
  const { setExitIntentTeaser, setExitIntentTeaserImage } = useQuizDraftStore();
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);

  const exitIntentConfig = useMemo<ExitIntentConfig>(
    () => ({
      width: String(exitIntentTeaser?.modalWidth ?? DEFAULT_EXIT_INTENT_CONFIG.width),
      widthUnit: exitIntentTeaser?.modalWidthUnit ?? DEFAULT_EXIT_INTENT_CONFIG.widthUnit,
      delay: String(exitIntentTeaser?.delaySeconds ?? DEFAULT_EXIT_INTENT_CONFIG.delay),
      cooldown: String(exitIntentTeaser?.cooldownDays ?? DEFAULT_EXIT_INTENT_CONFIG.cooldown),
      showOnMobile: exitIntentTeaser?.showOnMobile ?? DEFAULT_EXIT_INTENT_CONFIG.showOnMobile,
    }),
    [exitIntentTeaser]
  );

  const setExitIntentConfig = useCallback(
    (updater: (prev: ExitIntentConfig) => ExitIntentConfig) => {
      const next = updater(exitIntentConfig);
      const widthNum = Number(next.width);
      const delayNum = Number(next.delay);
      const cooldownNum = Number(next.cooldown);
      setExitIntentTeaser({
        modalWidth: Number.isFinite(widthNum) ? widthNum : undefined,
        modalWidthUnit: next.widthUnit,
        delaySeconds: Number.isFinite(delayNum) ? delayNum : undefined,
        cooldownDays: Number.isFinite(cooldownNum) ? cooldownNum : undefined,
        showOnMobile: next.showOnMobile,
      });
    },
    [exitIntentConfig, setExitIntentTeaser]
  );

  const teaserConfig = useMemo(
    () => ({
      layout: exitIntentTeaser?.layout ?? DEFAULT_TEASER_CONFIG.layout,
      heading: exitIntentTeaser?.heading ?? DEFAULT_TEASER_CONFIG.heading,
      body: exitIntentTeaser?.body ?? DEFAULT_TEASER_CONFIG.body,
      ctaText: exitIntentTeaser?.ctaText ?? DEFAULT_TEASER_CONFIG.ctaText,
      imageStorageId: exitIntentTeaser?.imageStorageId,
    }),
    [exitIntentTeaser]
  );

  const teaserImageUrl = useStorageUrl(teaserConfig.imageStorageId ?? null);

  useEffect(() => {
    return () => {
      if (teaserImagePreviewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(teaserImagePreviewUrl);
      }
    };
  }, [teaserImagePreviewUrl]);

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

  // ── Generated embed codes ───────────────────────────────────

  const inlineEmbedCode = useMemo(() => {
    const slug = quizMeta?.slug ?? '';
    const h = `${inlineConfig.height || DEFAULT_INLINE_CONFIG.height}${inlineConfig.heightUnit}`;
    return `<div class="aery-embed" data-aery-slug="${slug}" style="height: ${h}"></div>
<script async src="${embedScriptUrl}"></script>`;
  }, [quizMeta?.slug, embedScriptUrl, inlineConfig.height, inlineConfig.heightUnit]);

  const exitIntentEmbedCode = useMemo(() => {
    const slug = quizMeta?.slug ?? '';
    const attrs: string[] = [`data-aery-slug="${slug}"`, 'data-aery-mode="exit-intent"'];

    const w = `${exitIntentConfig.width || DEFAULT_EXIT_INTENT_CONFIG.width}${exitIntentConfig.widthUnit}`;
    attrs.push(`data-aery-ei-width="${w}"`);

    const delayNum = Number(exitIntentConfig.delay);
    const delayMs =
      Number.isFinite(delayNum) && delayNum > 0
        ? Math.round(delayNum * 1000)
        : Math.round(Number(DEFAULT_EXIT_INTENT_CONFIG.delay) * 1000);
    attrs.push(`data-aery-ei-delay="${delayMs}"`);

    const cooldownNum = Number(exitIntentConfig.cooldown);
    const cooldownMs =
      Number.isFinite(cooldownNum) && cooldownNum > 0
        ? Math.round(cooldownNum * 86_400_000)
        : Math.round(Number(DEFAULT_EXIT_INTENT_CONFIG.cooldown) * 86_400_000);
    attrs.push(`data-aery-ei-cooldown="${cooldownMs}"`);

    if (!exitIntentConfig.showOnMobile) {
      attrs.push('data-aery-ei-mobile="off"');
    }

    if (teaserConfig.heading !== DEFAULT_TEASER_CONFIG.heading) {
      attrs.push(`data-aery-ei-heading="${escapeAttr(teaserConfig.heading)}"`);
    }
    if (teaserConfig.body !== DEFAULT_TEASER_CONFIG.body) {
      attrs.push(`data-aery-ei-body="${escapeAttr(teaserConfig.body)}"`);
    }
    if (teaserConfig.ctaText !== DEFAULT_TEASER_CONFIG.ctaText) {
      attrs.push(`data-aery-ei-cta="${escapeAttr(teaserConfig.ctaText)}"`);
    }
    if (teaserConfig.layout !== DEFAULT_TEASER_CONFIG.layout) {
      attrs.push(`data-aery-ei-layout="${escapeAttr(teaserConfig.layout)}"`);
    }
    if (teaserConfig.imageStorageId && teaserImageUrl) {
      attrs.push(`data-aery-ei-image="${escapeAttr(teaserImageUrl)}"`);
    }

    return `<div class="aery-embed" ${attrs.join(' ')}></div>
<script async src="${embedScriptUrl}"></script>`;
  }, [quizMeta?.slug, embedScriptUrl, exitIntentConfig, teaserConfig, teaserImageUrl]);

  // ── Preview snippets for cards ──────────────────────────────

  const inlineCodePreview = useMemo(() => {
    const slug = quizMeta?.slug ?? '';
    return `<div class="aery-embed" data-aery-slug="${slug}" ...`;
  }, [quizMeta?.slug]);

  const exitIntentCodePreview = useMemo(() => {
    const slug = quizMeta?.slug ?? '';
    return `<div class="aery-embed" data-aery-slug="${slug}" data-aery-mode="exit-intent" ...`;
  }, [quizMeta?.slug]);

  // ── Copy handlers ───────────────────────────────────────────

  const handleCopyUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(runtimeUrl);
      toast.success('Link copied');
    } catch {
      toast.error('Failed to copy');
    }
  }, [runtimeUrl]);

  const handleCopyInlineCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(inlineEmbedCode);
      setInlineCopied(true);
      toast.success('Embed code copied');
      setTimeout(() => setInlineCopied(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  }, [inlineEmbedCode]);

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

  const handleTeaserImageUpload = useCallback(
    async (file: File) => {
      setIsUploadingTeaserImage(true);
      try {
        const processed = await processImageForUpload(file, { preset: 'default' });
        const uploadFile = processed.file ?? file;
        const url = await generateUploadUrl({});
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': uploadFile.type || 'application/octet-stream' },
          body: uploadFile,
        });
        if (!res.ok) throw new Error(`Upload failed (${res.status})`);
        const json = await res.json();
        const parsed = z.object({ storageId: StorageIdSchema }).safeParse(json);
        if (!parsed.success) throw new Error('Invalid response format');

        const objectUrl = URL.createObjectURL(uploadFile);
        setTeaserImagePreviewUrl(prev => {
          if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
          return objectUrl;
        });
        setExitIntentTeaserImage(parsed.data.storageId);
        toast.success('Teaser image uploaded');
      } catch {
        toast.error('Upload failed. Please try again.');
      } finally {
        setIsUploadingTeaserImage(false);
      }
    },
    [generateUploadUrl, setExitIntentTeaserImage]
  );

  const handleRemoveTeaserImage = useCallback(() => {
    setTeaserImagePreviewUrl(prev => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    setExitIntentTeaserImage(null);
  }, [setExitIntentTeaserImage]);

  return (
    <>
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

                    <div className="flex items-center gap-2">
                      {/* Settings icon for inline and exit-intent */}
                      {variant.id === 'inline' && isEnabled && !isComingSoon && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-slate-600"
                          onClick={() => setInlineConfigOpen(true)}
                          aria-label="Configure inline embed"
                        >
                          <Settings className="h-4 w-4" />
                        </Button>
                      )}
                      {variant.id === 'exit-intent' && isEnabled && !isComingSoon && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-slate-600"
                          onClick={() => setExitIntentConfigOpen(true)}
                          aria-label="Configure exit intent"
                        >
                          <Settings className="h-4 w-4" />
                        </Button>
                      )}
                      <Switch
                        checked={isEnabled}
                        onCheckedChange={() => toggleVariant(variant.id)}
                        disabled={isComingSoon}
                      />
                    </div>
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

                  {/* Inline Embed Code */}
                  {variant.id === 'inline' && isEnabled && quizMeta?.slug && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInlineConfigOpen(true)}
                        className="flex-1 cursor-pointer truncate rounded-md border border-border bg-muted px-3 py-2 text-left font-mono text-xs text-muted-foreground hover:border-primary/30 hover:bg-accent"
                      >
                        {inlineCodePreview}
                      </button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleCopyInlineCode}
                        aria-label="Copy embed code"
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
                        onClick={() => setExitIntentConfigOpen(true)}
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
                </Card>
              );
            })}
          </div>
        </section>

        {/* ── Inline Embed Configuration Dialog ──────────────────── */}
        <Dialog open={inlineConfigOpen} onOpenChange={setInlineConfigOpen}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Inline Embed Settings</DialogTitle>
              <DialogDescription>
                Configure how the quiz appears on your page, then copy the code below.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              {/* Height */}
              <div className="space-y-2">
                <Label>Height</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={100}
                    value={inlineConfig.height}
                    onChange={e => setInlineConfig(prev => ({ ...prev, height: e.target.value }))}
                    className="w-28"
                  />
                  <select
                    value={inlineConfig.heightUnit}
                    onChange={e =>
                      setInlineConfig(prev => ({
                        ...prev,
                        heightUnit: e.target.value as 'px' | 'vh',
                      }))
                    }
                    className="border-input h-10 rounded-md border bg-transparent px-3 py-2 text-sm"
                  >
                    <option value="px">pixels</option>
                    <option value="vh">% of screen</option>
                  </select>
                </div>
              </div>

              {/* Code preview */}
              <div className="relative">
                <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-border bg-foreground p-4 pr-16 text-sm text-background">
                  <code>{inlineEmbedCode}</code>
                </pre>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyInlineCode}
                  className="absolute top-2 right-2"
                >
                  {inlineCopied ? (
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
                  <li>Paste this code into your website where you want the quiz to appear</li>
                  <li>The quiz will load automatically when the page loads</li>
                </ol>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* ── Exit Intent Configuration Dialog ───────────────────── */}
        <Dialog open={exitIntentConfigOpen} onOpenChange={setExitIntentConfigOpen}>
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Exit Intent Popup</DialogTitle>
              <DialogDescription>
                Add a popup that appears when visitors try to leave your page
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* ── Section 1: Embed Code (hero) ── */}
              <div className="space-y-3">
                <p className="text-sm font-medium text-foreground">Add to Your Website</p>
                <p className="text-sm text-muted-foreground">Paste this code into your website:</p>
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
                        Copy Code
                      </>
                    )}
                  </Button>
                </div>
                <ol className="list-inside list-decimal space-y-1 text-sm text-muted-foreground">
                  <li>Paste into your website</li>
                  <li>Appears when visitors move to leave</li>
                  <li>
                    Each visitor sees it once every {exitIntentConfig.cooldown} day
                    {Number(exitIntentConfig.cooldown) === 1 ? '' : 's'}
                  </li>
                </ol>
              </div>

              <hr className="border-border" />

              {/* ── Section 2: Teaser Preview ── */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground">Teaser Preview</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setExitIntentConfigOpen(false);
                      setShowTestPreview(true);
                    }}
                  >
                    <Eye className="mr-1.5 h-4 w-4" />
                    Test Preview
                  </Button>
                </div>

                {/* Live preview card */}
                <div className="mx-auto w-full max-w-[320px] rounded-xl border border-border bg-white p-6 shadow-sm">
                  {teaserConfig.layout === 'split' ? (
                    <div className="flex gap-4">
                      <div className="flex h-28 w-[40%] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-200">
                        {teaserImagePreviewUrl || teaserImageUrl ? (
                          <img
                            src={teaserImagePreviewUrl ?? teaserImageUrl ?? ''}
                            alt="Teaser"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="h-6 w-6 text-slate-400" />
                        )}
                      </div>
                      <div className="flex flex-1 flex-col justify-center gap-2">
                        <h4 className="text-sm font-semibold leading-tight text-slate-900">
                          {teaserConfig.heading || '\u00A0'}
                        </h4>
                        <p className="text-xs leading-relaxed text-slate-500">
                          {teaserConfig.body || '\u00A0'}
                        </p>
                        <button
                          type="button"
                          className="mt-1 self-start rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white"
                        >
                          {teaserConfig.ctaText || '\u00A0'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-center">
                      <h4 className="text-base font-semibold text-slate-900">
                        {teaserConfig.heading || '\u00A0'}
                      </h4>
                      <p className="text-sm leading-relaxed text-slate-500">
                        {teaserConfig.body || '\u00A0'}
                      </p>
                      <button
                        type="button"
                        className="mt-1 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
                      >
                        {teaserConfig.ctaText || '\u00A0'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Collapsible: Customize Message */}
                <Collapsible>
                  <CollapsibleTrigger className="group flex w-full items-center gap-1.5 py-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground">
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-data-[state=open]:rotate-90" />
                    Customize Message
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="space-y-4 pt-3">
                      {/* Layout picker */}
                      <div className="space-y-2">
                        <Label>Layout</Label>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => setExitIntentTeaser({ layout: 'text-only' })}
                            className={`flex h-16 w-24 flex-col items-center justify-center gap-1 rounded-lg border-2 p-2 transition-colors ${
                              teaserConfig.layout === 'text-only'
                                ? 'border-indigo-500 bg-indigo-50'
                                : 'border-border bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="h-1.5 w-12 rounded-full bg-slate-400" />
                            <div className="h-1 w-14 rounded-full bg-slate-300" />
                            <div className="mt-0.5 h-2 w-10 rounded bg-slate-400" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setExitIntentTeaser({ layout: 'split' })}
                            className={`flex h-16 w-24 items-center gap-1.5 rounded-lg border-2 p-2 transition-colors ${
                              teaserConfig.layout === 'split'
                                ? 'border-indigo-500 bg-indigo-50'
                                : 'border-border bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="h-10 w-8 rounded bg-slate-300" />
                            <div className="flex flex-1 flex-col gap-0.5">
                              <div className="h-1.5 w-full rounded-full bg-slate-400" />
                              <div className="h-1 w-full rounded-full bg-slate-300" />
                              <div className="mt-0.5 h-2 w-6 rounded bg-slate-400" />
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Heading */}
                      <div className="space-y-2">
                        <Label>Heading</Label>
                        <Input
                          value={teaserConfig.heading}
                          onChange={e => setExitIntentTeaser({ heading: e.target.value })}
                        />
                      </div>

                      {/* Body */}
                      <div className="space-y-2">
                        <Label>Body</Label>
                        <Textarea
                          value={teaserConfig.body}
                          onChange={e => setExitIntentTeaser({ body: e.target.value })}
                          rows={3}
                        />
                      </div>

                      {/* CTA text */}
                      <div className="space-y-2">
                        <Label>CTA Text</Label>
                        <Input
                          value={teaserConfig.ctaText}
                          onChange={e => setExitIntentTeaser({ ctaText: e.target.value })}
                        />
                      </div>

                      {/* Image upload (split layout only) */}
                      {teaserConfig.layout === 'split' && (
                        <div className="space-y-2">
                          <Label>Image</Label>
                          <ImageUploader
                            onSelect={handleTeaserImageUpload}
                            remoteUrl={teaserImageUrl ?? undefined}
                            previewUrl={teaserImagePreviewUrl ?? undefined}
                            uploading={isUploadingTeaserImage}
                            accept={{ 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }}
                            maxSizeBytes={5 * 1024 * 1024}
                            onRemove={handleRemoveTeaserImage}
                          />
                        </div>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>

              <hr className="border-border" />

              {/* ── Section 3: Advanced Settings (collapsed) ── */}
              <Collapsible>
                <CollapsibleTrigger className="group flex w-full items-center gap-1.5 py-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground">
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-data-[state=open]:rotate-90" />
                  <span>Advanced Settings</span>
                  {exitIntentConfig.width === DEFAULT_EXIT_INTENT_CONFIG.width &&
                    exitIntentConfig.widthUnit === DEFAULT_EXIT_INTENT_CONFIG.widthUnit &&
                    exitIntentConfig.delay === DEFAULT_EXIT_INTENT_CONFIG.delay &&
                    exitIntentConfig.cooldown === DEFAULT_EXIT_INTENT_CONFIG.cooldown &&
                    exitIntentConfig.showOnMobile === DEFAULT_EXIT_INTENT_CONFIG.showOnMobile && (
                      <span className="ml-1 text-xs font-normal text-muted-foreground/60">
                        — using defaults
                      </span>
                    )}
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="space-y-4 pt-3">
                    {/* Modal width */}
                    <div className="space-y-2">
                      <Label>Modal Width</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min={200}
                          value={exitIntentConfig.width}
                          onChange={e =>
                            setExitIntentConfig(prev => ({ ...prev, width: e.target.value }))
                          }
                          className="w-28"
                        />
                        <select
                          value={exitIntentConfig.widthUnit}
                          onChange={e =>
                            setExitIntentConfig(prev => ({
                              ...prev,
                              widthUnit: e.target.value as 'px' | 'vw',
                            }))
                          }
                          className="border-input h-10 rounded-md border bg-transparent px-3 py-2 text-sm"
                        >
                          <option value="px">pixels</option>
                          <option value="vw">% of screen</option>
                        </select>
                      </div>
                    </div>

                    {/* Timing */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Delay before showing (seconds)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={exitIntentConfig.delay}
                          onChange={e =>
                            setExitIntentConfig(prev => ({ ...prev, delay: e.target.value }))
                          }
                        />
                        <p className="text-xs text-muted-foreground">Recommended: 10 seconds</p>
                      </div>

                      <div className="space-y-2">
                        <Label>Cooldown period (days)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={exitIntentConfig.cooldown}
                          onChange={e =>
                            setExitIntentConfig(prev => ({ ...prev, cooldown: e.target.value }))
                          }
                        />
                        <p className="text-xs text-muted-foreground">Prevents popup fatigue</p>
                      </div>
                    </div>

                    {/* Show on mobile */}
                    <div className="flex items-center justify-between">
                      <Label>Show on mobile</Label>
                      <Switch
                        checked={exitIntentConfig.showOnMobile}
                        onCheckedChange={v =>
                          setExitIntentConfig(prev => ({ ...prev, showOnMobile: v }))
                        }
                      />
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>
          </DialogContent>
        </Dialog>
      </CanvasLayout>

      {/* ── Test Preview Overlay ─────────────────────────────── */}
      {showTestPreview &&
        createPortal(
          <TeaserTestPreview
            teaserConfig={teaserConfig}
            imageUrl={teaserImagePreviewUrl ?? teaserImageUrl}
            onClose={() => setShowTestPreview(false)}
          />,
          document.body
        )}
    </>
  );
}
