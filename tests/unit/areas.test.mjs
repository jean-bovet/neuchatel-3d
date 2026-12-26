import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

// The areas of the Places page: each key and its views that are not rows of stages.json.
const source = readFileSync('src/app/destinations.ts', 'utf8');
const list = source.slice(source.indexOf('const groups = ['), source.indexOf('] as const;'));
const areas = [...list.matchAll(/\[\s*'[^']+',\s*'(\w+)',\s*'([^']*)'\s*\]/g)].map(match => ({
 key: match[1],
 ids: match[2].split(' ')
}));
const rows = JSON.parse(readFileSync('src/stages.json', 'utf8'));
const keys = areas.map(area => area.key);

test('the Places page has five areas with distinct keys', () => {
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
