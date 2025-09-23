import { Card } from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Tabs, TabsList, TabsTrigger } from '@aery/ui/components/tabs';
import { Avatar, AvatarFallback } from '@aery/ui/components/avatar';
import { Eye, Upload, ChevronRight } from 'lucide-react';
import { useEditorStore } from '@/hooks/use-editor-store';
import SaveStatus from '@/components/editor/save-status';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { Link } from 'react-router';
import { useQuizId } from '@/hooks/use-quiz-id';
import { api } from '@aery/backend/_generated/api';
import { useMutation, useQuery } from 'convex/react';
import { useAuthState } from '@/hooks/use-auth-state';
import { EditQuizModal } from './edit-quiz-modal';
import { useState } from 'react';

type Props = {
  onPublishClick?: () => void | Promise<void>;
  publishDisabled?: boolean;
  isPublished?: boolean;
};

export default function TopFloatingBar({
  onPublishClick,
  publishDisabled,
  isPublished,
}: Props) {
  const activeTab = useEditorStore(s => s.activeTab);
  const setActiveTab = useEditorStore(s => s.setActiveTab);
  const focusLogicResults = useEditorStore(s => s.focusLogicResults);
  const quizType = useQuizDraftStore(s => s.draft?.L?.quizType);
  const quizId = useQuizId();
  const businessProfile = useAuthState().activeBusinessProfile;
  const quizMeta = useQuery(api.quizzes.queries.getQuizMeta, { quizId });
  const updateQuizTitleMutation = useMutation(
    api.quizzes.mutations.updateQuizTitle
  );
  const [editQuizModalOpen, setEditQuizModalOpen] = useState(false);

  return (
    <>
      <div className="absolute top-4 right-4 left-4 z-10 flex items-center justify-between">
        <Card className="border-0 bg-white/95 px-4 py-2 shadow-lg backdrop-blur">
          <div className="flex items-center gap-3">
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
                {businessProfile?.name ?? 'Your Business'}
              </Button>
              <ChevronRight className="h-3 w-3 text-gray-400" />
              <span
                className="cursor-pointer text-[12px] no-underline"
                onClick={() => setEditQuizModalOpen(true)}
              >
                {quizMeta?.title ?? 'Untitled Quiz'}
              </span>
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
              if (
                v === 'build' ||
                v === 'design' ||
                v === 'logic' ||
                v === 'leads'
              ) {
                if (v === 'leads') {
                  useEditorStore.getState().jumpToLeads();
                } else if (v === 'logic' && quizType === 'eligibility') {
                  // Also switches tab to 'logic'
                  focusLogicResults();
                } else {
                  setActiveTab(v);
                }
              }
            }}
            className="p-1"
          >
            <TabsList className="grid w-full grid-cols-4 bg-transparent">
              <TabsTrigger
                value="build"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
              >
                Build
              </TabsTrigger>
              <TabsTrigger
                value="design"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
              >
                Design
              </TabsTrigger>
              <TabsTrigger
                value="logic"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
              >
                Logic
              </TabsTrigger>
              <TabsTrigger
                value="leads"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
              >
                Leads
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </Card>

        <Card className="border-0 bg-white/95 px-4 py-2 shadow-lg backdrop-blur">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" aria-label="Preview">
              <Eye className="h-4 w-4" />
              Preview
            </Button>
            <Button
              size="sm"
              onClick={onPublishClick}
              disabled={publishDisabled}
              variant={isPublished ? 'secondary' : 'default'}
            >
              <Upload className="h-4 w-4" />
              {isPublished ? 'Published' : 'Publish'}
            </Button>
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary text-primary-foreground">
                JD
              </AvatarFallback>
            </Avatar>
          </div>
        </Card>
      </div>
      <EditQuizModal
        open={editQuizModalOpen}
        onOpenChange={setEditQuizModalOpen}
        title={quizMeta?.title ?? 'Untitled Quiz'}
        onTitleChange={async title => {
          await updateQuizTitleMutation({ quizId, title });
          setEditQuizModalOpen(false);
        }}
      />
    </>
  );
}
