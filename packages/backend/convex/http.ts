import { httpRouter } from 'convex/server';
import { internal } from './_generated/api';
import type { ActionCtx } from './_generated/server';
import { httpAction } from './_generated/server';
import { streamProfileChat } from './businessProfiles/http';
import { getImage } from './images/http';
import { handleHubspotCallback } from './oauth/hubspot';
import { handlePipedriveCallback } from './oauth/pipedrive';
import { streamOnboardingChat } from './onboarding/http';
import { pilotCtaHandler, pilotCtaPreflight } from './pilot/http';
import { streamIdeationChat } from './quizIdeas/http';
import { streamQuizEditorChat } from './quizzes/editor/http';
import { streamResultPreview, streamResultRuntime } from './runtime/result_stream';
import { preflightResponse } from './utils/cors';

const http = httpRouter();

// HTTP routes will be added here as needed
http.route({
  path: '/test',
  method: 'GET',
  handler: httpAction(
    async () =>
      new Response(null, {
        status: 200,
      })
  ),
});

http.route({
  path: '/ideate/chat',
  method: 'POST',
  handler: streamIdeationChat,
});

http.route({
  path: '/ideate/chat',
  method: 'OPTIONS',
  handler: httpAction(async (_: ActionCtx, request: Request) => preflightResponse(request)),
});

http.route({
  path: '/profile/chat',
  method: 'POST',
  handler: streamProfileChat,
});

http.route({
  path: '/profile/chat',
  method: 'OPTIONS',
  handler: httpAction(async (_: ActionCtx, request: Request) => preflightResponse(request)),
});

http.route({
  path: '/onboarding/chat',
  method: 'POST',
  handler: streamOnboardingChat,
});

http.route({
  path: '/onboarding/chat',
  method: 'OPTIONS',
  handler: httpAction(async (_: ActionCtx, request: Request) => preflightResponse(request)),
});

http.route({
  path: '/editor/chat',
  method: 'POST',
  handler: streamQuizEditorChat,
});

http.route({
  path: '/editor/chat',
  method: 'OPTIONS',
  handler: httpAction(async (_: ActionCtx, request: Request) => preflightResponse(request)),
});

http.route({
  path: '/runtime/result/preview',
  method: 'POST',
  handler: streamResultPreview,
});

http.route({
  path: '/runtime/result/preview',
  method: 'OPTIONS',
  handler: httpAction(async (_: ActionCtx, request: Request) => preflightResponse(request)),
});

http.route({
  path: '/runtime/result/hosted',
  method: 'POST',
  handler: streamResultRuntime,
});

http.route({
  path: '/runtime/result/hosted',
  method: 'OPTIONS',
  handler: httpAction(async (_: ActionCtx, request: Request) => preflightResponse(request)),
});

// OAuth callback endpoints (provider-specific)
http.route({
  path: '/oauth/callback/hubspot',
  method: 'GET',
  handler: handleHubspotCallback,
});

http.route({
  path: '/oauth/callback/pipedrive',
  method: 'GET',
  handler: handlePipedriveCallback,
});

http.route({
  path: '/stripe/webhook',
  method: 'POST',
  handler: httpAction(async (ctx: ActionCtx, req: Request) => {
    const sig = req.headers.get('stripe-signature');
    if (!sig) return new Response('Missing signature', { status: 400 });
    const body = await req.arrayBuffer();
    try {
      await ctx.runAction(internal.billing.webhook.handle, {
        payload: body,
        signature: sig,
      });
      return new Response(null, { status: 200 });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('Invalid signature')) {
        return new Response('Invalid signature', { status: 400 });
      }
      if (message.includes('Webhook secret not set')) {
        return new Response('Webhook not configured', { status: 500 });
      }
      return new Response('Webhook error', { status: 500 });
    }
  }),
});

// Pilot CTA recording
http.route({
  path: '/pilot/cta',
  method: 'POST',
  handler: pilotCtaHandler,
});

http.route({
  path: '/pilot/cta',
  method: 'OPTIONS',
  handler: pilotCtaPreflight,
});

// Image/file retrieval endpoint
http.route({
  path: '/getImage',
  method: 'GET',
  handler: getImage,
});

http.route({
  path: '/getImage',
  method: 'OPTIONS',
  handler: httpAction(async (_: ActionCtx, request: Request) => preflightResponse(request)),
});

export default http;
