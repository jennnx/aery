import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { toast } from '@aery/ui/components/sonner';
import { useMutation } from 'convex/react';
import { useCallback, useEffect, useState } from 'react';

interface UseResearchEditProps {
  profileId: Id<'businessProfiles'> | undefined;
  researchValue: string;
}

export function useResearchEdit({ profileId, researchValue }: UseResearchEditProps) {
  const updateBusinessResearch = useMutation(api.businessProfiles.mutations.updateBusinessResearch);

  const [isResearchOpen, setIsResearchOpen] = useState(false);
  const [isEditingResearch, setIsEditingResearch] = useState(false);
  const [researchDraft, setResearchDraft] = useState('');
  const [isSavingResearch, setIsSavingResearch] = useState(false);

  const isResearchChanged = researchDraft !== researchValue;

  // Sync draft with actual value when not editing
  useEffect(() => {
    if (!isEditingResearch) {
      setResearchDraft(researchValue);
    }
  }, [isEditingResearch, researchValue]);

  const handleStartEditing = useCallback(() => {
    setResearchDraft(researchValue);
    setIsResearchOpen(true);
    setIsEditingResearch(true);
  }, [researchValue]);

  const handleCancel = useCallback(() => {
    setResearchDraft(researchValue);
    setIsEditingResearch(false);
  }, [researchValue]);

  const handleSave = useCallback(async () => {
    if (!profileId) return;

    // If no changes, just close editing mode
    if (researchDraft === researchValue) {
      setIsEditingResearch(false);
      return;
    }

    setIsSavingResearch(true);
    try {
      await updateBusinessResearch({
        businessProfileId: profileId,
        research: researchDraft,
      });
      toast.success('Research updated', {
        description: 'Business research notes were saved.',
      });
      setIsEditingResearch(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Please try again in a moment.';
      toast.error('Unable to save research', {
        description: message,
      });
    } finally {
      setIsSavingResearch(false);
    }
  }, [profileId, researchDraft, researchValue, updateBusinessResearch]);

  return {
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
  };
}
