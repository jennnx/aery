import { api } from '@aery/backend/_generated/api';
import type { Doc } from '@aery/backend/_generated/dataModel';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@aery/ui/components/collapsible';
import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@aery/ui/components/select';
import { toast } from '@aery/ui/components/sonner';
import { Textarea } from '@aery/ui/components/textarea';
import { useAction, useMutation, useQuery } from 'convex/react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  ExternalLink,
  Image,
  Loader2,
  Trash2,
  Video,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

type GenerationStatus = Doc<'pilotProspects'>['generationStatus'];

const STEPS: { status: GenerationStatus; label: string }[] = [
  { status: 'researching', label: 'Researching Business' },
  { status: 'generating_questions', label: 'Generating Questions' },
  { status: 'finalizing', label: 'Finalizing Quiz' },
  { status: 'publishing', label: 'Publishing' },
  { status: 'completed', label: 'Complete' },
];

function getStepIndex(status: GenerationStatus): number {
  if (status === 'failed' || status === 'pending') return -1;
  return STEPS.findIndex(s => s.status === status);
}

function StepIndicator({ step, currentIndex }: { step: (typeof STEPS)[0]; currentIndex: number }) {
  const stepIndex = STEPS.findIndex(s => s.status === step.status);
  const isComplete =
    currentIndex > stepIndex || (currentIndex === stepIndex && step.status === 'completed');
  const isCurrent = currentIndex === stepIndex && step.status !== 'completed';

  return (
    <div className="flex items-center gap-3">
      {isComplete ? (
        <CheckCircle2 className="h-4 w-4 text-green-500" />
      ) : isCurrent ? (
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
      ) : (
        <Circle className="text-muted-foreground h-4 w-4" />
      )}
      <span
        className={`text-sm ${
          isComplete ? 'text-green-500' : isCurrent ? 'text-primary' : 'text-muted-foreground'
        }`}
      >
        {step.label}
      </span>
    </div>
  );
}

const OFFER_TYPES = [
  { value: 'hero-magnet', label: 'Hero Magnet' },
  { value: 'exit-intent', label: 'Exit Intent' },
  { value: 'ad-library', label: 'Ad Library' },
  { value: 'high-intent', label: 'High Intent' },
] as const;

const PILOT_BASE_URL = 'https://tryaery.com/pilot';

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
  toast.success('Copied to clipboard');
}

function ProspectCard({ prospect }: { prospect: Doc<'pilotProspects'> }) {
  const isFinished =
    prospect.generationStatus === 'completed' || prospect.generationStatus === 'failed';
  const [isOpen, setIsOpen] = useState(!isFinished);
  const [mediaInput, setMediaInput] = useState(prospect.mediaUrl ?? '');
  const [mediaTypeInput, setMediaTypeInput] = useState<'loom' | 'screenshot'>(
    prospect.mediaType ?? 'loom'
  );

  const updateProspect = useMutation(api.pilot.mutations.updatePilotProspect);
  const deleteProspect = useMutation(api.pilot.mutations.deletePilotProspect);

  const currentStepIndex = getStepIndex(prospect.generationStatus);
  const pilotUrl = `${PILOT_BASE_URL}/${prospect.slug}`;

  const handleSaveMedia = async () => {
    try {
      await updateProspect({
        prospectId: prospect._id,
        mediaType: mediaTypeInput,
        mediaUrl: mediaInput || undefined,
      });
      toast.success('Media updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update media');
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete prospect "${prospect.companyName}"?`)) return;
    try {
      await deleteProspect({ prospectId: prospect._id });
      toast.success('Prospect deleted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete');
    }
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-transparent">
              {isOpen ? (
                <ChevronUp className="text-muted-foreground h-4 w-4" />
              ) : (
                <ChevronDown className="text-muted-foreground h-4 w-4" />
              )}
            </Button>
          </CollapsibleTrigger>
          <div>
            <div className="font-medium">{prospect.companyName}</div>
            <div className="text-muted-foreground text-sm">{prospect.companyUrl}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {prospect.ctaResponse && (
            <Badge
              variant={prospect.ctaResponse === 'booked' ? 'default' : 'secondary'}
              className={prospect.ctaResponse === 'booked' ? 'bg-green-500' : ''}
            >
              CTA: {prospect.ctaResponse}
            </Badge>
          )}
          <Badge
            variant={
              prospect.generationStatus === 'completed'
                ? 'default'
                : prospect.generationStatus === 'failed'
                  ? 'destructive'
                  : 'secondary'
            }
            className={prospect.generationStatus === 'completed' ? 'bg-green-500' : ''}
          >
            {prospect.generationStatus}
          </Badge>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={handleDelete}>
            <Trash2 className="text-muted-foreground h-4 w-4" />
          </Button>
        </div>
      </div>

      <CollapsibleContent className="mt-4 ml-12 space-y-4 border-t pt-4">
        {/* Generation progress */}
        {prospect.generationStatus === 'failed' ? (
          <div className="text-destructive flex items-center gap-3">
            <XCircle className="h-5 w-5" />
            <span className="text-sm">{prospect.generationError || 'An error occurred'}</span>
          </div>
        ) : prospect.generationStatus !== 'completed' ? (
          <div className="space-y-2">
            {STEPS.map(step => (
              <StepIndicator key={step.status} step={step} currentIndex={currentStepIndex} />
            ))}
          </div>
        ) : null}

        {/* Completed prospect actions */}
        {prospect.generationStatus === 'completed' && (
          <>
            {/* Pilot URL */}
            <div className="space-y-2">
              <Label className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                Pilot URL
              </Label>
              <div className="flex items-center gap-2">
                <code className="bg-muted flex-1 rounded px-3 py-2 text-sm">{pilotUrl}</code>
                <Button variant="outline" size="sm" onClick={() => copyToClipboard(pilotUrl)}>
                  <Copy className="mr-1 h-3 w-3" />
                  Copy
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a href={pilotUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-1 h-3 w-3" />
                    Open
                  </a>
                </Button>
              </div>
            </div>

            {/* Media */}
            <div className="space-y-2">
              <Label className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                Site Mock / Media
              </Label>
              <div className="flex items-center gap-2">
                <Select
                  value={mediaTypeInput}
                  onValueChange={v => setMediaTypeInput(v as 'loom' | 'screenshot')}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="loom">
                      <span className="flex items-center gap-1">
                        <Video className="h-3 w-3" /> Loom
                      </span>
                    </SelectItem>
                    <SelectItem value="screenshot">
                      <span className="flex items-center gap-1">
                        <Image className="h-3 w-3" /> Screenshot
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  className="flex-1"
                  placeholder={
                    mediaTypeInput === 'loom' ? 'https://www.loom.com/share/...' : 'Image URL'
                  }
                  value={mediaInput}
                  onChange={e => setMediaInput(e.target.value)}
                />
                <Button variant="outline" size="sm" onClick={handleSaveMedia}>
                  Save
                </Button>
              </div>
            </div>

            {/* Edit quiz link */}
            {prospect.quizId && (
              <Button asChild size="sm" variant="outline">
                <Link to={`/quiz/${prospect.quizId}/edit`}>Edit Quiz</Link>
              </Button>
            )}
          </>
        )}

        {/* Prospect details */}
        <div className="text-muted-foreground grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
          <span>Contact: {prospect.contactName}</span>
          <span>Email: {prospect.contactEmail || '—'}</span>
          <span>Offer: {prospect.offerType}</span>
          <span>Slug: {prospect.slug}</span>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export default function AdminPilotsPage() {
  const [companyName, setCompanyName] = useState('');
  const [companyUrl, setCompanyUrl] = useState('');
  const [slug, setSlug] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [offerType, setOfferType] = useState('hero-magnet');
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDescription, setQuizDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createProspect = useMutation(api.pilot.mutations.createPilotProspect);
  const generateQuiz = useAction(api.pilot.actions.generatePilotQuiz);
  const prospects = useQuery(api.pilot.queries.listPilotProspects);

  // Auto-generate slug from company name
  const handleCompanyNameChange = (value: string) => {
    setCompanyName(value);
    const autoSlug = value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setSlug(autoSlug);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName || !companyUrl || !slug || !contactName || !quizTitle) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const prospectId = await createProspect({
        slug,
        companyName,
        companyUrl,
        contactName,
        contactEmail: contactEmail || undefined,
        offerType,
        quizTitle,
        quizDescription: quizDescription || undefined,
      });

      toast.success('Prospect created! Generation starting...');

      // Clear form
      setCompanyName('');
      setCompanyUrl('');
      setSlug('');
      setContactName('');
      setContactEmail('');
      setQuizTitle('');
      setQuizDescription('');
      setIsSubmitting(false);

      // Fire off generation in background
      generateQuiz({
        prospectId,
        companyName,
        companyUrl,
        quizTitle,
        quizDescription: quizDescription || undefined,
      }).catch(error => {
        console.error('Background generation failed:', error);
        toast.error(`Generation failed for ${companyName}`);
      });
    } catch (error) {
      setIsSubmitting(false);
      toast.error(error instanceof Error ? error.message : 'Failed to create prospect');
    }
  };

  return (
    <div className="container mx-auto max-w-2xl py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Pilot Prospect Manager</h1>
        <p className="text-muted-foreground mt-2">
          Create and manage pilot prospect pages for outreach.
        </p>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Create New Prospect</CardTitle>
          <CardDescription>
            Enter company details and we'll generate a personalized pilot page with a live quiz.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name *</Label>
                <Input
                  id="companyName"
                  placeholder="CliForce"
                  value={companyName}
                  onChange={e => handleCompanyNameChange(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyUrl">Company URL *</Label>
                <Input
                  id="companyUrl"
                  type="url"
                  placeholder="https://cliforce.com"
                  value={companyUrl}
                  onChange={e => setCompanyUrl(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="slug">Slug *</Label>
                <Input
                  id="slug"
                  placeholder="cliforce"
                  value={slug}
                  onChange={e => setSlug(e.target.value)}
                  disabled={isSubmitting}
                />
                <p className="text-muted-foreground text-xs">tryaery.com/pilot/{slug || '...'}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactName">Contact Name *</Label>
                <Input
                  id="contactName"
                  placeholder="Jane Smith"
                  value={contactName}
                  onChange={e => setContactName(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="offerType">Offer Type</Label>
                <Select value={offerType} onValueChange={setOfferType} disabled={isSubmitting}>
                  <SelectTrigger id="offerType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OFFER_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactEmail">Contact Email</Label>
                <Input
                  id="contactEmail"
                  type="email"
                  placeholder="jane@cliforce.com"
                  value={contactEmail}
                  onChange={e => setContactEmail(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quizTitle">Quiz Title *</Label>
              <Input
                id="quizTitle"
                placeholder="CliForce Lead Gen Readiness Assessment"
                value={quizTitle}
                onChange={e => setQuizTitle(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quizDescription">Quiz Description</Label>
              <Textarea
                id="quizDescription"
                placeholder="A quick assessment to help CliForce visitors discover their lead gen potential..."
                value={quizDescription}
                onChange={e => setQuizDescription(e.target.value)}
                disabled={isSubmitting}
                rows={3}
              />
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Generate & Create'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {prospects && prospects.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Prospects</CardTitle>
            <CardDescription>{prospects.length} total</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {prospects.map(prospect => (
                <ProspectCard key={prospect._id} prospect={prospect} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
