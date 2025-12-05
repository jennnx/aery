import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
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
import { CheckCircle2, ChevronDown, ChevronUp, Circle, Loader2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

type JobStatus = 'researching' | 'generating_questions' | 'finalizing' | 'completed' | 'failed';

const STEPS: { status: JobStatus; label: string }[] = [
  { status: 'researching', label: 'Researching Business' },
  { status: 'generating_questions', label: 'Generating Questions' },
  { status: 'finalizing', label: 'Finalizing Quiz' },
  { status: 'completed', label: 'Complete' },
];

function getStepIndex(status: JobStatus): number {
  if (status === 'failed') return -1;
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
        <CheckCircle2 className="h-5 w-5 text-green-500" />
      ) : isCurrent ? (
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      ) : (
        <Circle className="text-muted-foreground h-5 w-5" />
      )}
      <span
        className={
          isComplete ? 'text-green-500' : isCurrent ? 'text-primary' : 'text-muted-foreground'
        }
      >
        {step.label}
      </span>
    </div>
  );
}

type Job = {
  _id: Id<'adminGenerationJobs'>;
  _creationTime: number;
  status: string;
  title: string;
  businessUrl: string;
  quizId?: Id<'quizzes'>;
  error?: string;
};

function JobCard({ job }: { job: Job }) {
  const isFinished = job.status === 'completed' || job.status === 'failed';
  // Open by default if the job is in progress
  const [isOpen, setIsOpen] = useState(!isFinished);
  const currentStepIndex = getStepIndex(job.status as JobStatus);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="border rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="p-0 hover:bg-transparent w-8 h-8">
              {isOpen ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>
          </CollapsibleTrigger>
          <div>
            <div className="font-medium">{job.title}</div>
            <div className="text-muted-foreground text-sm">{job.businessUrl}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge
            variant={
              job.status === 'completed'
                ? 'default'
                : job.status === 'failed'
                  ? 'destructive'
                  : 'secondary'
            }
            className={job.status === 'completed' ? 'bg-green-500' : ''}
          >
            {job.status}
          </Badge>
          {job.status === 'completed' && job.quizId && (
            <Button variant="outline" size="sm" asChild>
              <Link to={`/quiz/${job.quizId}/edit`}>Edit</Link>
            </Button>
          )}
        </div>
      </div>

      <CollapsibleContent className="mt-4 ml-12 space-y-4 border-t pt-4">
        {job.status === 'failed' ? (
          <div className="flex items-center gap-3 text-destructive">
            <XCircle className="h-5 w-5" />
            <span>{job.error || 'An error occurred'}</span>
          </div>
        ) : (
          <div className="space-y-3">
            {STEPS.map(step => (
              <StepIndicator key={step.status} step={step} currentIndex={currentStepIndex} />
            ))}
          </div>
        )}

        {job.status === 'completed' && job.quizId && (
          <div className="mt-4">
            <Button asChild size="sm" className="w-full md:w-auto">
              <Link to={`/quiz/${job.quizId}/edit`}>Open Quiz Editor</Link>
            </Button>
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

export default function AdminPage() {
  const [businessUrl, setBusinessUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'saas' | 'e-commerce' | 'services' | 'other'>('saas');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createAdminJob = useMutation(api.admin.mutations.createAdminGenerationJob);
  const adminGenerateQuiz = useAction(api.admin.actions.adminGenerateQuiz);
  const recentJobs = useQuery(api.admin.queries.getRecentJobs);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessUrl || !title || !description) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsSubmitting(true);
    try {
      // Create the job record first (instant)
      const jobId = await createAdminJob({
        businessUrl,
        title,
        description,
        category,
      });

      toast.success('Generation started!');

      // Clear form immediately
      setBusinessUrl('');
      setTitle('');
      setDescription('');
      setIsSubmitting(false);

      // Kick off the long-running process in background
      // We don't await this here because we want the UI to be responsive
      // The Recent Jobs list will update automatically via Convex subscription
      adminGenerateQuiz({
        businessUrl,
        title,
        description,
        category,
        jobId,
      }).catch(error => {
        console.error('Background generation failed:', error);
        toast.error(`Generation failed for ${title}`);
      });
    } catch (error) {
      setIsSubmitting(false);
      toast.error(error instanceof Error ? error.message : 'Failed to start quiz generation');
    }
  };

  return (
    <div className="container mx-auto max-w-2xl py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Admin Quiz Generator</h1>
        <p className="text-muted-foreground mt-2">
          Generate a complete quiz from a business URL instantly.
        </p>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Generate Quiz</CardTitle>
          <CardDescription>
            Enter the business details and we'll create a fully branded quiz.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="businessUrl">Business URL</Label>
              <Input
                id="businessUrl"
                type="url"
                placeholder="https://example.com"
                value={businessUrl}
                onChange={e => setBusinessUrl(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Quiz Title</Label>
              <Input
                id="title"
                placeholder="Cloud Security Audit"
                value={title}
                onChange={e => setTitle(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Quiz Description</Label>
              <Textarea
                id="description"
                placeholder="A quick 8-question assessment on the user's cloud security posture..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                disabled={isSubmitting}
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Business Category</Label>
              <Select
                value={category}
                onValueChange={v => setCategory(v as typeof category)}
                disabled={isSubmitting}
              >
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="saas">SaaS</SelectItem>
                  <SelectItem value="e-commerce">E-commerce</SelectItem>
                  <SelectItem value="services">Services</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Starting...
                </>
              ) : (
                'Generate Quiz'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {recentJobs && recentJobs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Jobs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentJobs.map(job => (
                <JobCard key={job._id} job={job} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
