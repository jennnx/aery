import { zid } from 'convex-helpers/server/zod';
import z from 'zod';
import { api } from '../_generated/api';
import { httpAction } from '../_generated/server';
import { createHubspotAuthorizationURL } from './hubspot';

export const IntegrationOAuthProviderSchema = z.enum(['hubspot']);
export type IntegrationOAuthProviders = z.infer<typeof IntegrationOAuthProviderSchema>;

export const startOAuthFlow = httpAction(async (ctx, request) => {
  // Check auth. Will throw if invalid.
  await ctx.runQuery(api.users.queries.me);

  // Parse query parameters from URL
  const url = new URL(request.url);
  const req = z
    .object({
      provider: IntegrationOAuthProviderSchema,
      businessProfileId: zid('businessProfiles'),
    })
    .safeParse({
      provider: url.searchParams.get('provider'),
      businessProfileId: url.searchParams.get('businessProfileId'),
    });

  if (!req.success) {
    return new Response('Invalid query parameters', { status: 400 });
  }

  const { provider, businessProfileId } = req.data;

  // Future-proof: each provider handler takes businessProfileId
  switch (provider) {
    case 'hubspot':
      return createHubspotAuthorizationURL(businessProfileId);
    default:
      throw new Error('Invalid provider — unreachable code.');
  }
});
