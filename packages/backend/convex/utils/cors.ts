export function cors(initialHeaders: Headers) {
  const headers = new Headers(initialHeaders);
  headers.set('Access-Control-Allow-Origin', process.env.CLIENT_ORIGIN!);
  headers.set('Access-Control-Allow-Credentials', 'true');
  headers.set('Vary', 'origin');
  return headers;
}
