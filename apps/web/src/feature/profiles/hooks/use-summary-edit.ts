import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { toast } from '@aery/ui/components/sonner';
import { useMutation } from 'convex/react';
import { useCallback, useEffect, useState } from 'react';

interface UseSummaryEditProps {
  profileId: Id<'businessProfiles'> | undefined;
  summaryValue: string;
}

export function useSummaryEdit({ profileId, summaryValue }: UseSummaryEditProps) {
  const setBusinessSummary = useMutation(api.businessProfiles.mutations.setBusinessSummary);

  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState('');
  const [isSavingSummary, setIsSavingSummary] = useState(false);

  const isSummaryChanged = summaryDraft !== summaryValue;

  // Sync draft with actual value when not editing
  useEffect(() => {
    if (!isEditingSummary) {
      setSummaryDraft(summaryValue);
    }
  }, [isEditingSummary, summaryValue]);

  const handleStartEditing = useCallback(() => {
    setSummaryDraft(summaryValue);
    setIsEditingSummary(true);
  }, [summaryValue]);

  const handleCancel = useCallback(() => {
    setSummaryDraft(summaryValue);
    setIsEditingSummary(false);
  }, [summaryValue]);

  const handleSave = useCallback(async () => {
    if (!profileId) return;

    // If no changes, just close editing mode
    if (summaryDraft === summaryValue) {
      setIsEditingSummary(false);
      return;
    }

    setIsSavingSummary(true);
    try {
      await setBusinessSummary({
        businessProfileId: profileId,
        summary: summaryDraft,
      });
      toast.success('Summary updated', {
        description: 'Business summary was saved.',
      });
      setIsEditingSummary(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Please try again in a moment.';
      toast.error('Unable to save summary', {
        description: message,
      });
    } finally {
      setIsSavingSummary(false);
    }
  }, [profileId, summaryDraft, summaryValue, setBusinessSummary]);

  return {
    isEditingSummary,
    summaryDraft,
    setSummaryDraft,
    isSavingSummary,
    isSummaryChanged,
    handleStartEditing,
    handleCancel,
    handleSave,
  };
}
