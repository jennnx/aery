export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Handle API routes or other custom logic here
    if (url.pathname.startsWith('/api/')) {
      // You can add custom API logic here
      return new Response(JSON.stringify({ message: 'API endpoint' }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Serve static assets for all other requests
    try {
      return await env.ASSETS.fetch(request);
    } catch (e) {
      // Fallback for SPA routing
      const indexRequest = new Request(new URL('/', url));
      return await env.ASSETS.fetch(indexRequest);
    }
  },
};
