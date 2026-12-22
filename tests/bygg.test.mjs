// Kontroll av den ferdige sida. Krever `npm run build` først; hoppes over uten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIST = process.env.DIST || join(import.meta.dirname, '..', 'dist');
const skip = existsSync(DIST) ? false : 'dist/ mangler — kjør npm run build først';

// JSON-LD vises ikke på sida. LodgingBusiness manglet i over fire måneder uten
// at noen så det (se ERFARINGER.md).
const jsonLd = html =>
  [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));

test('/umbukta har strukturerte data for utleiehytta', { skip }, () => {
  const blokker = jsonLd(readFileSync(join(DIST, 'umbukta', 'index.html'), 'utf8'));
  assert.ok(blokker.some(b => b['@type'] === 'LodgingBusiness'));
});

test('strukturerte data er gyldig JSON på alle sider', { skip }, () => {
  for (const fil of readdirSync(DIST, { recursive: true }).filter(f => f.endsWith('.html'))) {
    assert.doesNotThrow(() => jsonLd(readFileSync(join(DIST, fil), 'utf8')), fil);
  }
});

test('interne lenker har skråstrek til slutt (GitHub Pages omdirigerer ellers)', { skip }, () => {
  for (const fil of readdirSync(DIST, { recursive: true }).filter(f => f.endsWith('.html'))) {
    const lenker = readFileSync(join(DIST, fil), 'utf8').matchAll(/href=(?:"|&quot;|&#34;)(\/[^"&#?]*)/g);
    const uten = [...lenker].map(m => m[1]).filter(sti => !/\/$|\.\w+$/.test(sti));
    assert.deepEqual(uten, [], fil);
  }
});
