/**
 * Pilot CTA HTTP Handler
 *
 * Public endpoint for recording prospect CTA responses.
 * No auth required — prospects access this via their pilot page.
 */

import { internal } from '../_generated/api';
import type { ActionCtx } from '../_generated/server';
import { httpAction } from '../_generated/server';

/**
 * POST /pilot/cta
 * Records a prospect's CTA response (booked, not_now, no).
 */
export const pilotCtaHandler = httpAction(async (ctx: ActionCtx, request: Request) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
  };

  try {
    const body = (await request.json()) as { slug?: string; response?: string };

    if (!body.slug || !body.response) {
      return new Response(JSON.stringify({ error: 'Missing slug or response' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const validResponses = ['booked', 'not_now', 'no'] as const;
    if (!validResponses.includes(body.response as (typeof validResponses)[number])) {
      return new Response(JSON.stringify({ error: 'Invalid response value' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    await ctx.runMutation(internal.pilot.mutations.recordCtaResponse, {
      slug: body.slug,
      response: body.response as 'booked' | 'not_now' | 'no',
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';

    if (message === 'Already responded') {
      return new Response(JSON.stringify({ error: 'Already responded' }), {
        status: 409,
        headers: corsHeaders,
      });
    }

    if (message === 'Prospect not found') {
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: corsHeaders,
      });
    }

    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});

/**
 * OPTIONS /pilot/cta
 * CORS preflight for the CTA endpoint.
 */
export const pilotCtaPreflight = httpAction(async () => {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
});
