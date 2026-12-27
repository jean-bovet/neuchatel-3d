// Run with node --test tests/unit/translations.test.mjs. A text that has no
// entry is shown in English without any error, so this is the only guard.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync, readdirSync} from 'node:fs';
import {createServer} from 'vite';

globalThis.document = {documentElement: {lang: 'fr'}};
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const [{messages, t, viewName}, {labels, findText}] = await Promise.all([
 server.ssrLoadModule('/src/app/locale.ts'),
 server.ssrLoadModule('/src/app/findLocale.ts')
]).finally(() => server.close());

const src = new URL('../../src/', import.meta.url);
const text = value => typeof value === 'string' && value.trim() === value && value.length > 0;

test('every message has a French, a German and an Italian text', () => {
 const entries = Object.entries(messages);
 assert.ok(entries.length > 300);
 for (const [key, row] of entries) {
  assert.ok(text(key), 'key "' + key + '"');
  assert.ok(row.length === 3 && row.every(text), key);
 }
});

test('every search label has its four texts', () => {
 for (const [key, row] of Object.entries(labels)) assert.ok(row.length === 4 && row.every(text), key);
});

test('every text the code asks for has an entry', () => {
 const asked = new Set();
 for (const name of readdirSync(src, {recursive: true})) {
  if (!name.endsWith('.ts')) continue;
  const code = readFileSync(new URL(name, src), 'utf8');
  for (const [, quote, key] of code.matchAll(/\bt\(\s*(['"])((?:\\.|(?!\1).)*)\1\s*\)/g))
   asked.add(key.replaceAll('\\' + quote, quote));
 }
 assert.ok(asked.size > 100, 'only ' + asked.size + ' texts found in the code');
 assert.deepEqual(
  [...asked].filter(key => !(key in messages)),
  [],
  'texts without translations'
 );
});

test('the page language picks the text, and unknown names pass through', () => {
 assert.equal(t('Settings'), 'Réglages');
 assert.equal(findText('copy'), 'Copier le lien');
 assert.equal(t('Collégiale de Neuchâtel'), 'Collégiale de Neuchâtel');
 assert.equal(viewName('Settings · Collégiale de Neuchâtel'), 'Réglages · Collégiale de Neuchâtel');
});
