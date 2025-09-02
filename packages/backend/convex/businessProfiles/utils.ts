import type { Doc, Id } from '../_generated/dataModel';

export type ProfiledBusinessProfile = Doc<'businessProfiles'> & {
  profilingState: 'success' | 'error' | 'idle';
  summary: string;
  research: string;
};

export const isProfiled = (
  businessProfile: Doc<'businessProfiles'>
): businessProfile is ProfiledBusinessProfile => {
  if (businessProfile.profilingState === 'running') {
    return false;
  }

  if (!businessProfile.summary) {
    return false;
  }

  if (!businessProfile.research) {
    return false;
  }

  return true;
};

export type ProfilingStatus = {
  profileId: Id<'businessProfiles'>;
  profilingState: Doc<'businessProfiles'>['profilingState'];
  profilingStep: Doc<'businessProfiles'>['profilingStep'];
  summary: string | null;
};

export const toProfilingStatus = (
  profile: Doc<'businessProfiles'>
): ProfilingStatus => ({
  profileId: profile._id,
  profilingState: profile.profilingState,
  profilingStep: profile.profilingStep,
  summary: profile.summary ?? null,
});
