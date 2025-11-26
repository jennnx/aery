import type { Id } from '@aery/backend/_generated/dataModel';
import { Navigate, useParams } from 'react-router';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { useProfileData } from '../hooks/use-profile-data';
import { useResearchEdit } from '../hooks/use-research-edit';
import { useSummaryEdit } from '../hooks/use-summary-edit';
import { ProfileHeader } from './profile-header';
import { ProfileLoadingState } from './profile-loading-state';
import { ProfileMetadataCard } from './profile-metadata-card';
import { ProfileNotFoundState } from './profile-not-found-state';
import { ProfileResearchSection } from './profile-research-section';
import { ProfileSummaryCard } from './profile-summary-card';

export default function ProfileDetailPage() {
  const params = useParams<{ profileId: string }>();
  const rawProfileId = params.profileId;
  const profileId = rawProfileId as Id<'businessProfiles'> | undefined;

  const { profile, isLoading, isActive, isSwitching, handleSwitchProfile } =
    useProfileData(profileId);

  const summaryValue = profile?.summary ?? '';
  const {
    isEditingSummary,
    summaryDraft,
    setSummaryDraft,
    isSavingSummary,
    isSummaryChanged,
    handleStartEditing: handleStartEditingSummary,
    handleCancel: handleCancelSummary,
    handleSave: handleSaveSummary,
  } = useSummaryEdit({ profileId, summaryValue });

  const researchValue = profile?.research ?? '';
  const {
    isResearchOpen,
    setIsResearchOpen,
    isEditingResearch,
    researchDraft,
    setResearchDraft,
    isSavingResearch,
    isResearchChanged,
    handleStartEditing,
    handleCancel,
    handleSave,
  } = useResearchEdit({ profileId, researchValue });

  if (!profileId) {
    return <Navigate to="/profiles" replace={true} />;
  }

  if (isLoading) {
    return (
      <div className="min-h-full bg-background">
        <UniversalMainPadding className="py-8 lg:py-12">
          <div className="mx-auto w-full max-w-5xl">
            <ProfileLoadingState />
          </div>
        </UniversalMainPadding>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-full bg-background">
        <UniversalMainPadding className="py-8 lg:py-12">
          <div className="mx-auto w-full max-w-5xl">
            <ProfileNotFoundState />
          </div>
        </UniversalMainPadding>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background">
      <UniversalMainPadding className="overflow-y-auto py-8 lg:py-12">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 pb-16">
          <ProfileHeader
            name={profile.name}
            logoUrl={profile.logoUrl}
            websiteUrl={profile.websiteUrl}
            isActive={isActive}
            isSwitching={isSwitching}
            onSwitch={handleSwitchProfile}
          />

          <div className="grid gap-10">
            <div className="grid gap-10 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <ProfileSummaryCard
                  summary={profile.summary}
                  isEditing={isEditingSummary}
                  summaryDraft={summaryDraft}
                  onSummaryDraftChange={setSummaryDraft}
                  isSaving={isSavingSummary}
                  isChanged={isSummaryChanged}
                  onStartEditing={handleStartEditingSummary}
                  onCancel={handleCancelSummary}
                  onSave={handleSaveSummary}
                />
              </div>
              <div>
                <ProfileMetadataCard websiteUrl={profile.websiteUrl} isActive={isActive} />
              </div>
            </div>

            <ProfileResearchSection
              research={profile.research}
              isOpen={isResearchOpen}
              onOpenChange={setIsResearchOpen}
              isEditing={isEditingResearch}
              researchDraft={researchDraft}
              onResearchDraftChange={setResearchDraft}
              isSaving={isSavingResearch}
              isChanged={isResearchChanged}
              onStartEditing={handleStartEditing}
              onCancel={handleCancel}
              onSave={handleSave}
            />
          </div>
        </div>
      </UniversalMainPadding>
    </div>
  );
}
