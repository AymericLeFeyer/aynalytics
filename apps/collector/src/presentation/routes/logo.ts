import { LOGO_SVG } from '@aynalytics/core';
import type { FastifyInstance } from 'fastify';

/** Logo public (sans auth) : /logo.svg et /public/logo.svg, utilisable depuis n'importe quel site. */
export function logoRoutes(app: FastifyInstance): void {
  for (const url of ['/logo.svg', '/public/logo.svg']) {
    app.get(url, { logLevel: 'warn' }, async (_request, reply) =>
      reply
        .headers({
          'cache-control': 'public, max-age=86400',
          'cross-origin-resource-policy': 'cross-origin',
        })
        .header('content-type', 'image/svg+xml; charset=utf-8')
        .send(LOGO_SVG),
    );
  }
}
