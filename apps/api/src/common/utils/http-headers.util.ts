import type { IncomingHttpHeaders } from 'node:http';

/**
 * Converts Node/Fastify incoming HTTP headers into a Web Standard `Headers` object
 * for Better Auth API calls and request handlers.
 */
export function toWebHeaders(
  rawHeaders: IncomingHttpHeaders | Record<string, string | string[] | undefined>,
): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(rawHeaders)) {
    if (typeof value === 'string') {
      headers.append(key, value);
    } else if (Array.isArray(value)) {
      for (const item of value) {
        headers.append(key, item);
      }
    }
  }
  return headers;
}
