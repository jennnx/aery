import type { Doc } from '../_generated/dataModel';

export type ProfiledBusinessProfile = Doc<'businessProfiles'> & {
  summary: string;
  research: string;
};

export const isProfiled = (
  businessProfile: Doc<'businessProfiles'>
): businessProfile is ProfiledBusinessProfile => {
  if (!businessProfile.summary) return false;
  if (!businessProfile.research) return false;
  return true;
};
