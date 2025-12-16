import { api } from '@aery/backend/_generated/api';
import { validateDraftAsRelease } from '@aery/types';
import { Button } from '@aery/ui/components/button';
import { Card } from '@aery/ui/components/card';
import { Tabs, TabsList, TabsTrigger } from '@aery/ui/components/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { useMutation, useQuery } from 'convex/react';
import { ArrowLeft, ChevronRight, Eye, Upload, Wand2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { UserMenu } from '@/components/user-menu';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useQuizId } from '@/feature/quizzes/editor/hooks/use-quiz-id';
import { useAppAuth } from '@/hooks/use-app-auth';
import { getOS } from '@/lib/get-operating-system';
import { EditQuizModal } from '../edit-quiz-modal';
import { PreviewValidationDialog } from '../preview-validation-dialog';
import SaveStatus from '../ui/save-status';
import './top-floating-bar.css';

type Props = {
  onPublishClick?: () => void | Promise<void>;
  publishDisabled?: boolean;
  isPublished?: boolean;
};

export default function TopFloatingBar({ onPublishClick, publishDisabled, isPublished }: Props) {
  const activeTab = useEditorStore(s => s.activeTab);
  const setActiveTab = useEditorStore(s => s.setActiveTab);
  const quizId = useQuizId();
  const { activeBusinessProfile } = useAppAuth();
  const quizMeta = useQuery(api.quizzes.queries.getQuizMeta, { quizId });
  const updateQuizTitleMutation = useMutation(api.quizzes.mutations.updateQuizTitle);
  const [editQuizModalOpen, setEditQuizModalOpen] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Array<string>>([]);
  const [validationDialogOpen, setValidationDialogOpen] = useState(false);
  const draft = useQuizDraftStore(s => s.draft);
  const navigate = useNavigate();

  const handlePreviewClick = useCallback(() => {
    if (!draft) return;

    const validation = validateDraftAsRelease(draft);
    if (!validation.ok) {
      setValidationErrors(validation.errors);
      setValidationDialogOpen(true);
      return;
    }

    navigate(`/quiz/${quizId}/preview`);
  }, [draft, navigate, quizId]);

  return (
    <>
      <div className="absolute top-4 right-4 left-4 z-10 flex items-center justify-between">
        <Card className="border-0 bg-white/95 px-4 py-2 shadow-lg backdrop-blur">
          <div className="flex items-center gap-3">
            <Link to="/quizzes" aria-label="Back to quizzes">
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-gray-100">
                <ArrowLeft className="h-4 w-4 text-gray-600" />
              </Button>
            </Link>
            <div className="h-6 w-px bg-gray-200" />
            <Link to="/" aria-label="Go to home">
              <div className="flex h-8 w-8 items-center justify-center">
                <img
                  alt="Aery"
                  src="/aery_logo.webp"
                  className="h-8 w-auto"
                  decoding="async"
                  fetchPriority="high"
                  draggable="false"
                />
              </div>
            </Link>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0 text-sm text-gray-600 hover:text-gray-900"
              >
                {activeBusinessProfile?.name ?? 'Your Business'}
              </Button>
              <ChevronRight className="h-3 w-3 text-gray-400" />
              <button
                type="button"
                className="cursor-pointer text-[12px] no-underline"
                onClick={() => setEditQuizModalOpen(true)}
              >
                {quizMeta?.title ?? 'Untitled Quiz'}
              </button>
            </div>
            <div className="ml-2 flex items-center gap-2">
              <SaveStatus />
            </div>
          </div>
        </Card>

        <Card className="border-0 bg-white/95 shadow-lg backdrop-blur">
          <Tabs
            value={activeTab}
            onValueChange={v => {
              if (v === 'leads') {
                useEditorStore.getState().jumpToLeads();
              } else if (v === 'build' || v === 'design' || v === 'results' || v === 'share') {
                setActiveTab(v);
              }
            }}
            className="p-1"
          >
            <TabsList className="relative grid w-full grid-cols-5 bg-transparent">
              <TabsTrigger
                value="build"
                className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:text-slate-900"
              >
                {activeTab === 'build' && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 rounded-md bg-slate-100"
                    transition={{
                      type: 'tween',
                      duration: 0.3,
                      ease: 'easeInOut',
                    }}
                  />
                )}
                <span className="relative z-10">Build</span>
              </TabsTrigger>
              <TabsTrigger
                value="design"
                className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:text-slate-900"
              >
                {activeTab === 'design' && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 rounded-md bg-slate-100"
                    transition={{
                      type: 'tween',
                      duration: 0.3,
                      ease: 'easeInOut',
                    }}
                  />
                )}
                <span className="relative z-10">Design</span>
              </TabsTrigger>
              <TabsTrigger
                value="results"
                className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:text-slate-900"
              >
                {activeTab === 'results' && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 rounded-md bg-slate-100"
                    transition={{
                      type: 'tween',
                      duration: 0.3,
                      ease: 'easeInOut',
                    }}
                  />
                )}
                <span className="relative z-10">Results</span>
              </TabsTrigger>
              <TabsTrigger
                value="leads"
                className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:text-slate-900"
              >
                {activeTab === 'leads' && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 rounded-md bg-slate-100"
                    transition={{
                      type: 'tween',
                      duration: 0.3,
                      ease: 'easeInOut',
                    }}
                  />
                )}
                <span className="relative z-10">Leads</span>
              </TabsTrigger>
              <TabsTrigger
                value="share"
                className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:text-slate-900"
              >
                {activeTab === 'share' && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 rounded-md bg-slate-100"
                    transition={{
                      type: 'tween',
                      duration: 0.3,
                      ease: 'easeInOut',
                    }}
                  />
                )}
                <span className="relative z-10">Share</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </Card>

        <Card className="border-0 bg-white/95 px-4 py-2 shadow-lg backdrop-blur">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handlePreviewClick}
              aria-label="Open preview"
            >
              <Eye className="h-4 w-4" />
              Preview
            </Button>
            <Button
              size="sm"
              className="border-secondary"
              onClick={onPublishClick}
              disabled={publishDisabled}
              variant={'outline'}
            >
              {isPublished ? (
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Publish
            </Button>
            <UserMenu triggerClassName="h-8 w-8" />
            <div className="h-6 w-px bg-gray-200" />
            <TooltipProvider>
              <Tooltip delayDuration={300}>
                <TooltipTrigger asChild={true}>
                  <Button
                    variant={useEditorStore(s => s.isWorkbenchOpen) ? 'default' : 'ghost'}
                    size="sm"
                    className={`h-8 w-8 p-0 ${useEditorStore(s => s.isWorkbenchOpen) ? 'rainbow-border' : ''}`}
                    onClick={() => useEditorStore.getState().toggleWorkbench()}
                    aria-label="Toggle AI Workbench"
                  >
                    <Wand2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="border-border bg-muted border">
                  <kbd className="text-primary bg-transparent px-1.5 py-0.5 font-mono text-xs">
                    {getOS() === 'macOS' ? '⌘' : 'Ctrl'} + /
                  </kbd>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </Card>
      </div>
      <EditQuizModal
        open={editQuizModalOpen}
        onOpenChange={setEditQuizModalOpen}
        title={quizMeta?.title ?? 'Untitled Quiz'}
        purpose={quizMeta?.purpose ?? ''}
        onSave={async details => {
          await updateQuizTitleMutation({
            quizId,
            title: details.title,
            purpose: details.purpose,
          });
          setEditQuizModalOpen(false);
        }}
      />
      <PreviewValidationDialog
        open={validationDialogOpen}
        onOpenChange={setValidationDialogOpen}
        errors={validationErrors}
      />
    </>
  );
}
