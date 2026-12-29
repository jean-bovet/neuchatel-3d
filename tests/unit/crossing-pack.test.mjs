import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import config from '../../vite.config.mjs';
import {zebras} from '../../src/roads/crossingData.ts';

test('the production crossing table preserves every coordinate, bar count and gap', async () => {
 const path = new URL('../../src/roads/crossingData.ts', import.meta.url);
 const id = fileURLToPath(path).replaceAll('\\', '/');
 const plugin = config.plugins.find(p => p.name === 'compact-crossings');
 assert.equal(plugin.apply, 'build');
 const source = plugin.transform(readFileSync(path, 'utf8'), id);
 const packed = await import('data:text/javascript,' + encodeURIComponent(source));
 assert.deepEqual(packed.zebras, zebras);
 assert.throws(() => plugin.transform('export const zebras = [[0.001]];', id), /exactly/);
});
