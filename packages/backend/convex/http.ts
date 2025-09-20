import { httpRouter } from 'convex/server';
import { httpAction } from './_generated/server';
import { streamIdeationChat } from './quizIdeas/http';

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
  handler: httpAction(async (_, request) => {
    const headers = request.headers;
    if (
      headers.get('Origin') !== null &&
      headers.get('Access-Control-Request-Method') !== null &&
      headers.get('Access-Control-Request-Headers') !== null
    ) {
      const requestedHeaders =
        headers.get('Access-Control-Request-Headers') ??
        'Content-Type, Authorization';
      return new Response(null, {
        headers: new Headers({
          'Access-Control-Allow-Origin': process.env.CLIENT_ORIGIN!,
          'Access-Control-Allow-Credentials': 'true',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': requestedHeaders,
          'Access-Control-Max-Age': '86400',
          Vary: 'origin',
        }),
      });
    }
    return new Response();
  }),
});

export default http;
