import type { Id } from '@aery/backend/types';
import { ConvexHttpClient } from 'convex/browser';

// Hardcoded to avoid importing @aery/backend/_generated/api which breaks Vercel Edge runtime
// biome-ignore lint/suspicious/noExplicitAny: Workaround for Vercel Edge runtime
const getRuntimeReleaseBySlug = 'runtime/queries:getRuntimeReleaseBySlug' as any;

export const config = {
  runtime: 'edge',
};

const BOT_USER_AGENT_PATTERN =
  /bot|crawler|spider|crawling|facebookexternalhit|Discordbot|LinkedInBot|Slackbot|Twitterbot|WhatsApp|Telegram|Mastodon|redditbot/i;

const DEFAULT_TITLE = 'AI Quiz';
const DEFAULT_DESCRIPTION = 'Take this interactive quiz powered by Aery.';

type RuntimeRelease = {
  title: string;
  payload?: {
    C?: {
      welcome?: {
        title?: string;
        subtitle?: string;
      };
    };
  };
  socialPreviewImageStorageId?: Id<'_storage'>;
  welcomeImageStorageId?: Id<'_storage'>;
  welcomeImageExternalUrl?: string;
};

type Meta = {
  title: string;
  description: string;
  imageUrl?: string;
  canonicalUrl: string;
};

function isBot(userAgent: string | null): boolean {
  if (!userAgent) return false;
  return BOT_USER_AGENT_PATTERN.test(userAgent);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function absoluteUrl(request: Request, path: string): string {
  const url = new URL(path, request.url);
  return url.toString();
}

export function getSlug(url: URL): string | null {
  const directSlug = url.searchParams.get('slug');
  if (directSlug) return directSlug;

  const pathMatch = url.pathname.match(/^\/q\/([^/?#]+)/);
  const slugPart = pathMatch?.[1];
  return slugPart ? decodeURIComponent(slugPart) : null;
}

function buildMeta(request: Request, slug: string, release: RuntimeRelease | null): Meta {
  const welcome = release?.payload?.C?.welcome;
  const title = welcome?.title?.trim() || release?.title || DEFAULT_TITLE;
  const description = welcome?.subtitle?.trim() || DEFAULT_DESCRIPTION;

  const ogImageStorageId: Id<'_storage'> | undefined = release?.socialPreviewImageStorageId;
  const welcomeImageStorageId: Id<'_storage'> | undefined = release?.welcomeImageStorageId;

  const imageUrl = ogImageStorageId
    ? absoluteUrl(request, `/_image/${ogImageStorageId}`)
    : welcomeImageStorageId
      ? absoluteUrl(request, `/_image/${welcomeImageStorageId}`)
      : release?.welcomeImageExternalUrl;
  const canonicalUrl = absoluteUrl(request, `/q/${encodeURIComponent(slug)}`);

  return { title, description, imageUrl, canonicalUrl };
}

function injectMeta(html: string, meta: Meta): string {
  const metaTags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(meta.canonicalUrl)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonicalUrl)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
  ];

  if (meta.imageUrl) {
    metaTags.push(
      `<meta property="og:image" content="${escapeHtml(meta.imageUrl)}" />`,
      `<meta name="twitter:image" content="${escapeHtml(meta.imageUrl)}" />`
    );
  }

  const combinedMeta = metaTags.join('\n');

  const titleReplaced = html.replace(/<title>.*<\/title>/i, '');
  return titleReplaced.replace('</head>', `${combinedMeta}\n</head>`);
}

async function fetchRuntimeRelease(
  slug: string,
  convexUrl?: string
): Promise<RuntimeRelease | null> {
  if (!convexUrl) {
    return null;
  }

  try {
    const client = new ConvexHttpClient(convexUrl);
    const data = await client.query(getRuntimeReleaseBySlug, {
      slug,
    });
    return data ?? null;
  } catch (error) {
    console.error('Failed to load runtime release for OG tags', error);
    return null;
  }
}

async function fetchBaseHtml(request: Request): Promise<string> {
  const baseResponse = await fetch(new URL('/index.html', request.url));
  return baseResponse.text();
}

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const slug = getSlug(url);
  const bot = isBot(request.headers.get('user-agent'));

  // Always serve the base HTML so the runtime app still bootstraps for users.
  const baseHtml = await fetchBaseHtml(request);

  if (!slug) {
    return new Response(baseHtml, {
      status: 400,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  // Short-circuit for non-bot requests: humans get static HTML immediately.
  // The SPA will hydrate and fetch quiz data via Convex WebSocket.
  // This eliminates the Convex HTTP query latency (~200-400ms) for human users.
  if (!bot) {
    return new Response(baseHtml, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, s-maxage=31536000, immutable',
      },
    });
  }

  // Bots only: Query Convex and inject OG meta tags for rich social previews.
  // No caching for bot responses to ensure fresh OG data after quiz republish.
  const convexUrl = process.env.VITE_CONVEX_URL ?? process.env.CONVEX_URL;
  const release = await fetchRuntimeRelease(slug, convexUrl);
  const meta = buildMeta(request, slug, release);
  const htmlWithMeta = injectMeta(baseHtml, meta);

  return new Response(htmlWithMeta, {
    status: release ? 200 : 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
