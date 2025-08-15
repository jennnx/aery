import type { Doc } from "../_generated/dataModel";

export type ProfiledBusinessProfile = Doc<"businessProfiles"> & {
  profilingState: "success" | "error" | "idle";
  summary: string;
  research: string;
};

export const isProfiled = (
  businessProfile: Doc<"businessProfiles">,
): businessProfile is ProfiledBusinessProfile => {
  if (businessProfile.profilingState === "running") {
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
