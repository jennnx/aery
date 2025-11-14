# Convex Functions Audit

This document lists all queries, mutations, actions, internalQueries, internalMutations, internalActions, and their z-equivalents (zQuery, zMutation, zAction, zInternalQuery, zInternalMutation, zInternalAction) organized by module and file.


## Modules

### analytics/
*(No functions found)*

### billing/

#### `billing/queries.ts`
- [x] `billingState` - zQuery
- [x] `promotionalPricing` - zQuery
- [x] `findUserByStripeCustomerId` - zQuery

#### `billing/mutations.ts`
- [ ] `setUserStripeCustomerId` - zInternalMutation
- [ ] `setSubscriptionState` - zInternalMutation

#### `billing/actions.ts`
- [ ] `ensureStripeCustomer` - zAction
- [ ] `createCheckoutSession` - zAction
- [ ] `createBillingPortalSession` - zAction

#### `billing/usage/queries.ts`
- [ ] `getPlanUsage` - zQuery
- [ ] `getRemainingFreeLeadsForQuiz` - zQuery
- [ ] `getRemainingFreePreviewsForWeek` - zQuery
- [ ] `canPerformUsageEvent` - zInternalQuery

#### `billing/usage/mutations.ts`
- [ ] `consume` - zInternalMutation

#### `billing/usage/domains/queries.ts`
- [ ] `canUserCreateNewQuiz` - zQuery
- [ ] `canUserCreateNewProfile` - zQuery
- [ ] `getPreviewUsageStatus` - zQuery
- [ ] `getMagicEditUsageStatus` - zQuery

### businessProfiles/

#### `businessProfiles/queries.ts`
- [ ] `getBusinessProfiles` - zQuery
- [ ] `getBusinessProfileById` - zQuery
- [ ] `getRunningProfilingJobId` - zQuery
- [ ] `getBusinessProfile` - zInternalQuery
- [ ] `_getBusinessProfileForUser` - zInternalQuery
- [ ] `getActiveBusinessProfileSummary` - zQuery

#### `businessProfiles/mutations.ts`
- [ ] `setActiveBusinessProfile` - zMutation
- [ ] `setBusinessProfileLogoURL` - zMutation
- [ ] `setBusinessProfileLogoId` - zMutation
- [ ] `updateBusinessResearch` - zMutation
- [ ] `setBusinessSummary` - zMutation
- [ ] `createBusinessProfile` - zMutation
- [ ] `saveBusinessResearchAndSummary` - zInternalMutation
- [ ] `saveProfileFromResearch` - zInternalMutation
- [ ] `startBusinessProfiling` - zMutation

#### `businessProfiles/actions.ts`
- [ ] `runBusinessProfiling` - zInternalAction
- [ ] `checkUrlExists` - zAction
- [ ] `saveManualProfiling` - zAction

### crm/

#### `crm/queries.ts`
- [ ] `_internalGetLeadSyncContext` - zInternalQuery

#### `crm/actions.ts`
- [ ] `_internalSyncLead` - zInternalAction

#### `crm/hubspot/queries.ts`
- [ ] `_internalShouldSyncLeadToHubspot` - zInternalQuery

#### `crm/hubspot/mutations.ts`
- [ ] `_updateHubspotSyncStatus` - zInternalMutation

#### `crm/pipedrive/queries.ts`
- [ ] `_internalShouldSyncLeadToPipedrive` - zInternalQuery

#### `crm/pipedrive/mutations.ts`
- [ ] `_updatePipedriveSyncStatus` - zInternalMutation

### images/

#### `images/process.ts`
- [ ] `processImageVariants` - zAction

### leads/

#### `leads/queries.ts`
- [ ] `getDashboardStats` - zQuery
- [ ] `getDashboardDailyLeads` - zQuery
- [ ] `getTopQuizzes` - zQuery
- [ ] `countRecentLeads` - zQuery
- [ ] `getRecentLeads` - zQuery
- [ ] `getLeadsForTable` - zQuery
- [ ] `countLeadsForTable` - zQuery
- [ ] `getLeadById` - zQuery
- [ ] `getLeadResultById` - zQuery

#### `leads/actions.ts`
- [ ] `compileMdxForResult` - zAction

### oauth/

#### `oauth/queries.ts`
- [ ] `getOAuthConnectionsForProfile` - zQuery
- [ ] `getTokensForProviderDecrypted` - zQuery

#### `oauth/mutations.ts`
- [ ] `storeOAuthTokens` - zInternalMutation
- [ ] `startOAuthFlow` - zMutation
- [ ] `_lookupOAuthCode` - zInternalMutation
- [ ] `_deleteOAuthCode` - zInternalMutation
- [ ] `_deletedCorruptedOAuthConnection` - zInternalMutation

### onboarding/

#### `onboarding/queries.ts`
- [ ] `getProfilingJobStatus` - zQuery
- [ ] `getBusinessProfileSnapshot` - zQuery
- [ ] `getInProgressOnboardingQuiz` - zQuery

#### `onboarding/mutations.ts`
- [ ] `saveManualBusinessDetails` - zMutation

#### `onboarding/actions.ts`
- [ ] `generateOnboardingMetadata` - zInternalAction
- [ ] `saveOnboardingMetadata` - zInternalMutation
- [ ] `updateQuizCreationJobId` - zInternalMutation
- [ ] `createOnboardingQuiz` - zAction

### quizIdeas/

#### `quizIdeas/actions.ts`
- [ ] `ideateQuiz` - zAction

### quizzes/

#### `quizzes/queries.ts`
- [ ] `getDraft` - zQuery
- [ ] `getQuizSummary` - zQuery
- [ ] `getQuizMeta` - zQuery
- [ ] `getActiveReleaseInfo` - zQuery
- [ ] `getLatestRelease` - zQuery
- [ ] `hasUnpublishedChanges` - zQuery
- [ ] `listForActiveProfile` - zQuery
- [ ] `listReleasesForQuiz` - zQuery
- [ ] `getQuizCreationStatus` - zQuery
- [ ] `getRunningQuizCreationJobId` - zQuery
- [ ] `getQuizDetail` - zQuery

#### `quizzes/mutations.ts`
- [ ] `upsertDraft` - zMutation
- [ ] `createMinimalQuiz` - zMutation
- [ ] `beginQuizCreation` - zMutation
- [ ] `retryQuizGeneration` - zMutation
- [ ] `finalizeQuizGeneration` - zInternalMutation
- [ ] `clearQuestionImages` - zMutation
- [ ] `deleteBusinessLogoImage` - zMutation
- [ ] `deleteQuiz` - zMutation
- [ ] `publishDraft` - zMutation
- [ ] `activateRelease` - zMutation
- [ ] `deactivateQuiz` - zMutation
- [ ] `updateQuizTitle` - zMutation
- [ ] `internalUpdateQuizTitle` - zInternalMutation
- [ ] `updateQuizSyncSettings` - zMutation
- [ ] `internalUpdateQuizSyncSettings` - zInternalMutation

#### `quizzes/actions.ts`
- [ ] `generateQuiz` - zAction
// Note: `regenerateResultsPrompt` was removed as part of the results prompt cleanup.

#### `quizzes/editor/queries.ts`
- [ ] `getQuizOutline` - zQuery
- [ ] `getQuestion` - zQuery
- [ ] `getWelcomeScreen` - zQuery
- [ ] `getResultsConfig` - zQuery
- [ ] `getLeadsConfig` - zQuery
- [ ] `getDesignConfig` - zQuery
- [ ] `listChatsByQuizId` - zQuery
- [ ] `getChatInfo` - zQuery
- [ ] `getChat` - zInternalQuery
- [ ] `getDraft` - zInternalQuery
- [ ] `getQuizForContext` - zInternalQuery
- [ ] `getMessagesForChat` - zQuery

#### `quizzes/editor/mutations.ts`
- [ ] `createChat` - zMutation
- [ ] `updateChatTitle` - zInternalMutation
- [ ] `insertMessage` - zInternalMutation
- [ ] `updateChatTotalTokenCount` - zInternalMutation
- [ ] `updateContextHash` - zInternalMutation
- [ ] `clearContextHashes` - zInternalMutation

#### `quizzes/editor/actions.ts`
- [ ] `_internalGenerateChatSummary` - zInternalAction
- [ ] `generateFieldEditSuggestion` - zAction

#### `quizzes/editor/drafts.ts`
- [ ] `getDraftSuggestion` - zInternalMutation
- [ ] `saveDraftSuggestion` - zInternalMutation
- [ ] `deleteDraftSuggestion` - zInternalMutation
- [ ] `commitDraftSuggestion` - zMutation

#### `quizzes/editor/read_write_tools.ts`
- [ ] `readEntireQuiz` - zInternalMutation

#### `quizzes/editor/rag_search.ts`
- [ ] `searchKnowledge` - zInternalAction

#### `quizzes/editor/context_injection.ts`
- [ ] `prepareUserMessageWithUniversalContext` - zInternalQuery

### researchPacks/

#### `researchPacks/queries.ts`
- [ ] `getResearchPackById` - zInternalQuery

#### `researchPacks/mutations.ts`
- [ ] `bulkInsertResearchPacks` - zMutation

#### `researchPacks/actions.ts`
- [ ] `getResearchPack` - zInternalAction

### runtime/

#### `runtime/queries.ts`
- [ ] `getRuntimeReleaseBySlug` - zQuery
- [ ] `getResultsRuntimeContext` - zQuery
- [ ] `getResultsPreviewContext` - zQuery
- [ ] `_internalGetSubmissionDetails` - zInternalQuery

#### `runtime/mutations.ts`
- [ ] `storeSubmission` - zMutation
- [ ] `previewStoreSubmission` - zMutation
- [ ] `_internalSaveLeadData` - zInternalMutation
- [ ] `createSession` - zMutation
- [ ] `startSession` - zMutation
- [ ] `completeSession` - zMutation
- [ ] `_internalMarkGenerationMs` - zInternalMutation
- [ ] `recordImpression` - zMutation

#### `runtime/actions.ts`
- [ ] `generateQuizResult` - zAction
- [ ] `generateQuizResultPreview` - zAction
- [ ] `_internalGenerateLead` - zInternalAction

### seed/

#### `seed/queries.ts`
- [ ] `getDraft` - zInternalQuery

#### `seed/mutations.ts`
- [ ] `insertBusinessProfile` - zInternalMutation
- [ ] `insertQuiz` - zInternalMutation
- [ ] `insertDraft` - zInternalMutation
- [ ] `insertRelease` - zInternalMutation
- [ ] `insertSubmission` - zInternalMutation
- [ ] `insertLead` - zInternalMutation
- [ ] `insertSession` - zInternalMutation
- [ ] `insertImpression` - zInternalMutation

#### `seed/actions.ts`
- [ ] `seedMockData` - zInternalAction

### uploads/

#### `uploads.ts`
- [ ] `generateUploadUrl` - zMutation
- [ ] `deleteFile` - zMutation

### files/

#### `files.ts`
- [ ] `getUrl` - zQuery

### feedback/

#### `feedback.ts`
- [ ] `create` - zMutation

### utils/

#### `utils/scheduled_functions.ts`
- [ ] `getScheduledFunctionStatus` - zQuery

#### `billing/webhook.ts`
- [ ] `handle` - zInternalAction

### users/

#### `users/queries.ts`
- [ ] `isOnboarded` - zQuery
- [ ] `authState` - zQuery
- [ ] `me` - zQuery
- [ ] `userExists` - zInternalQuery

#### `users/mutations.ts`
- [ ] `syncUser` - zMutation
- [ ] `ensureAppUserMutation` - zMutation
- [ ] `bootstrapAuth` - zMutation
- [ ] `ensureActiveBusinessProfile` - zMutation
- [ ] `completeOnboarding` - zMutation

### rag_uploads.ts

#### `rag_uploads.ts`
- [ ] `ingestUploadedDocument` - zAction

### rag_uploads_mutations.ts

#### `rag_uploads_mutations.ts`
- [ ] `_upsertKnowledgeDocForStorage` - internalMutation (uses vEntryId - no Zod equivalent)

---

## Summary Statistics

### By Type
- **Queries**: 56
- **Mutations**: 38
- **Actions**: 15
- **InternalQueries**: 14
- **InternalMutations**: 36
- **InternalActions**: 9

### By Zod vs Standard
- **zQuery**: 56
- **query**: 0
- **zMutation**: 40
- **mutation**: 0
- **zAction**: 15
- **action**: 0
- **zInternalQuery**: 14
- **internalQuery**: 0
- **zInternalMutation**: 34
- **internalMutation**: 1
- **zInternalAction**: 9
- **internalAction**: 0

### Total Functions: 168

---

## Notes

- Functions prefixed with `_` are internal and should not be called directly from the client
- Functions using `zQuery`, `zMutation`, `zAction`, etc. have Zod-based type validation
- Standard `query`, `mutation`, `action` functions use Convex validators (`v.*`)
- Internal functions (`internal*`) are only accessible from other Convex functions, not from the client
- Some functions remain as Convex functions (e.g., `rag_uploads_mutations.ts`) because they use validators without Zod equivalents (e.g., `vEntryId` from `@convex-dev/rag`)

