import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import test from 'node:test';

// The areas Places shows in its search results: each key and its views that are not rows of stages.json.
const source = readFileSync('src/app/destinations.ts', 'utf8');
const list = source.slice(source.indexOf('const groups = ['), source.indexOf('] as const;'));
const areas = [...list.matchAll(/\[\s*'[^']+',\s*'(\w+)',\s*'([^']*)'\s*\]/g)].map(match => ({
 key: match[1],
 ids: match[2].split(' ')
}));
const rows = JSON.parse(readFileSync('src/stages.json', 'utf8'));
const keys = areas.map(area => area.key);

test('Places opens on fourteen views, and each has its picture', () => {
 const start = source.indexOf('const landmarks = [');
 const block = source.slice(start, source.indexOf('\n];', start));
 const ids = [...block.matchAll(/\['(\w+)', '[^']+'\]/g)].map(match => match[1]);
 assert.equal(ids.length, 14);
 const known = [...rows.map(row => row.id), ...areas.flatMap(area => area.ids)];
 for (const id of ids) assert.ok(known.includes(id), 'No view named ' + id);
 // The same fourteen twice: the small pictures of Places, and the large ones of the place pages.
 const pictures = ids.map(id => id + '.webp').sort();
 assert.deepEqual(readdirSync('public/places').sort(), [...pictures, 'large'].sort());
 assert.deepEqual(readdirSync('public/places/large').sort(), pictures);
});

test('Places has five areas with distinct keys', () => {
 assert.equal(areas.length, 5);
 assert.equal(new Set(keys).size, 5);
});

test('every area key in stages.json names an area of the Places page', () => {
 for (const {id, area} of rows)
  assert.ok(
   area === undefined || keys.includes(area),
   `src/stages.json: view "${id}" has area "${area}". Use one of ${keys.join(', ')}, or leave "area" out.`
  );
});

test('every view has one id and at most one area', () => {
 const ids = [...rows.map(row => row.id), ...areas.flatMap(area => area.ids)];
 const twice = ids.filter((id, i) => ids.indexOf(id) < i);
 assert.deepEqual(twice, [], 'Listed twice, in src/stages.json or src/app/destinations.ts: ' + twice.join(', '));
});

test('stages.json keeps one row per line', () => {
 const lines = readFileSync('src/stages.json', 'utf8').trimEnd().split('\n');
 assert.equal(lines.length, rows.length + 2);
 for (const line of lines.slice(1, -1)) assert.match(line, /^ \{"id":"\w+",.*\},?$/);
});
