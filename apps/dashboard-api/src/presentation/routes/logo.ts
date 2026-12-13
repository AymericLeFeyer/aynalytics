import { LOGO_SVG } from '@aynalytics/core';
import type { FastifyInstance } from 'fastify';

/** Logo public (sans basic auth, chargeable depuis un autre site) : meme logo que le collector. */
export function logoRoutes(app: FastifyInstance): void {
  app.get('/logo.svg', { logLevel: 'warn' }, async (_request, reply) =>
    reply
      .headers({
        'cache-control': 'public, max-age=86400',
        'cross-origin-resource-policy': 'cross-origin',
        'content-type': 'image/svg+xml; charset=utf-8',
      })
      .send(LOGO_SVG),
  );
}
