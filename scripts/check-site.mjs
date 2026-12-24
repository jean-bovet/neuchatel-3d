// The built site carries its licences and its map source. No browser needed.
import assert from 'node:assert/strict';
import {lstatSync, readFileSync, readdirSync} from 'node:fs';

const read = name => readFileSync('dist/' + name, 'utf8');
for (const entry of readdirSync('dist', {recursive: true})) {
 const name = entry.replaceAll('\\', '/'),
  file = lstatSync('dist/' + name);
 assert.ok(!name.startsWith('.') && !name.includes('/.'), 'Hidden file in the site: ' + name);
 assert.ok(file.isDirectory() || file.isFile(), 'Not a plain file: ' + name);
}
assert.ok(read('index.html').length);
assert.ok(read('credits.html').includes('github.com/chchaoo/chicago-cityscape'), 'Inspiration credit is missing');
const notices = read('NOTICES.txt');
for (const path of [
 'LICENSE',
 'node_modules/three/LICENSE',
 'node_modules/suncalc/LICENSE',
 'public/data/REGIONAL_CREDITS.txt'
])
 assert.ok(notices.includes(readFileSync(path, 'utf8').trim()), 'NOTICES.txt lacks ' + path);
assert.ok(JSON.parse(read('map-source.json')).files['public/data/geography.json'].roads.length);
console.log('Licences, credits and map source are in the site');
