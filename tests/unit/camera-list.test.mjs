import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import config from '../../vite.config.mjs';

test('the production camera table preserves every view and its optional fields', async () => {
 const path = new URL('../../src/stages.json', import.meta.url);
 const plugin = config.plugins.find(p => p.name === 'compact-camera-list');
 const source = plugin.transform('', fileURLToPath(path).replaceAll('\\', '/'));
 const {default: cameras} = await import('data:text/javascript,' + encodeURIComponent(source));
 assert.deepEqual(cameras, JSON.parse(readFileSync(path, 'utf8')));
});
