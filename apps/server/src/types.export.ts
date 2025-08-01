// This file will be used to define and export types that the client can import and use

import type {
  PersistMessageInput,
  SerializedValidatedUIMessage,
  ValidatedUIMessage,
} from '$/modules/quiz/message.schemas';
import type { AppType } from '$/server';

export type { AppType };
export * from '$/generated/prisma/client';
export {
  BusinessProfileResponseSchema,
  BusinessProfileSummarySchema,
  type BusinessProfileResponse,
  type BusinessProfileSummary,
} from '$/modules/business-profile/business-profile.schemas';

export type {
  ValidatedUIMessage,
  SerializedValidatedUIMessage,
  PersistMessageInput,
};
