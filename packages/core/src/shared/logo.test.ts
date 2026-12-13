import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LOGO_SVG } from './logo';

const publicFile = (name: string) =>
  readFileSync(
    fileURLToPath(new URL(`../../../../apps/dashboard-web/public/${name}`, import.meta.url)),
    'utf8',
  );

describe('logo', () => {
  it('est identique sur le collector, l API et le front (favicon)', () => {
    expect(publicFile('logo.svg').trim()).toBe(LOGO_SVG);
    expect(publicFile('favicon.svg').trim()).toBe(LOGO_SVG);
  });
});
