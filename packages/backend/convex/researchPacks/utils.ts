import type { Doc, Id } from "../_generated/dataModel";

export type ResearchPackSnippet = {
  id: Id<"researchPacks">;
  vertical: string;
  businessModel: string;
};

export const toSnippet = (
  researchPack: Doc<"researchPacks">,
): ResearchPackSnippet => {
  return {
    id: researchPack._id,
    vertical: researchPack.vertical,
    businessModel: researchPack.businessModel,
  };
};
