import { httpRouter } from 'convex/server';
import { httpAction } from './_generated/server';
import { streamIdeationChat } from './quizIdeas/http';
import { streamProfileChat } from './businessProfiles/http';
import { streamOnboardingChat } from './onboarding/http';
import { preflightResponse } from './utils/cors';
import { internal } from './_generated/api';

const http = httpRouter();

// HTTP routes will be added here as needed
http.route({
  path: '/test',
  method: 'GET',
  handler: httpAction(async () => {
    return new Response(null, {
      status: 200,
    });
  }),
});

http.route({
  path: '/ideate/chat',
  method: 'POST',
  handler: streamIdeationChat,
});

http.route({
  path: '/ideate/chat',
  method: 'OPTIONS',
  handler: httpAction(async (_, request) => preflightResponse(request)),
});

http.route({
  path: '/profile/chat',
  method: 'POST',
  handler: streamProfileChat,
});

http.route({
  path: '/profile/chat',
  method: 'OPTIONS',
  handler: httpAction(async (_, request) => preflightResponse(request)),
});

http.route({
  path: '/onboarding/chat',
  method: 'POST',
  handler: streamOnboardingChat,
});

http.route({
  path: '/onboarding/chat',
  method: 'OPTIONS',
  handler: httpAction(async (_, request) => preflightResponse(request)),
});

http.route({
  path: '/stripe/webhook',
  method: 'POST',
  handler: httpAction(async (ctx, req) => {
    const sig = req.headers.get('stripe-signature');
    if (!sig) return new Response('Missing signature', { status: 400 });
    const body = await req.arrayBuffer();
    await ctx.runAction(internal.billing.webhook.handle, {
      payload: body,
      signature: sig,
    });
    return new Response(null, { status: 200 });
  }),
});

export default http;
