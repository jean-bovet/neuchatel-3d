import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {transformWithEsbuild} from 'vite';
import config from '../../vite.config.mjs';

const plugin = config.plugins.find(p => p.name === 'compact-messages');
const path = new URL('../../src/app/locale.ts', import.meta.url);
const id = fileURLToPath(path).replaceAll('\\', '/');
const {code} = await transformWithEsbuild(readFileSync(path, 'utf8'), id);

test('the production columns preserve every message and language fallback', async () => {
 assert.equal(plugin.apply, 'build');
 assert.equal(plugin.transform(code, 'src/other.ts'), undefined);
 const packed = plugin.transform(code, id);
 assert.ok(packed.length < code.length);
 for (const lang of ['en', 'fr', 'de', 'it']) {
  const load = source => {
   const module = source
    .replace('./parcsMessages', new URL('parcsMessages.ts', path).href)
    .replace('document.documentElement.lang', JSON.stringify(lang));
   return import('data:text/javascript,' + encodeURIComponent(module));
  };
  const before = await load(code),
   after = await load(packed);
  assert.deepEqual(Object.entries(after.messages), Object.entries(before.messages));
  for (const key of [...Object.keys(before.messages), 'Unknown place']) assert.equal(after.t(key), before.t(key));
 }
});

test('the message packer rejects ambiguous separators and nonliteral entries', () => {
 for (const replacement of ['"Main|entrance"', '["Main entrance" + "other"]']) {
  assert.throws(() => plugin.transform(code.replace('"Main entrance"', replacement), id), /Cannot pack/);
 }
});
