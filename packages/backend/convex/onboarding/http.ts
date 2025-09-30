import { httpAction } from '../_generated/server';
import { cors } from '../utils/cors';

export const streamOnboardingChat = httpAction(async (_, request) => {
  const headers = cors(new Headers());
  // TODO: connect to onboarding workflow when implemented
  const body = await request.json();
  void body;

  return new Response(JSON.stringify({ status: 'not-implemented' }), {
    status: 200,
    headers,
  });
});
