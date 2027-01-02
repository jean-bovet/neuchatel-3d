import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const entries = read('public/whats-new.json');
// Views built into the viewer, beside the named places. `flight` starts the flight.
const source = readFileSync('src/app/views.ts', 'utf8');
const builtIn = [...source.matchAll(/(?:^\s*|[{,]\s*)(\w+):\s*\{\s*position:\s*\[/gm)].map(match => match[1]);
const views = new Set([
 ...read('src/stages.json').map(place => place.id),
 ...builtIn,
 'pury360',
 'lesparcs',
 'lesvalangines',
 'flight'
]);
for (const mode of ['sources', 'aerial', 'ages', 'waterfront', 'maps', 'early', '1776', 'buildings'])
 views.add('history-' + mode);

test('each improvement appears once and occupies one complete line for union merges', () => {
 const lines = readFileSync('public/whats-new.json', 'utf8').trimEnd().split('\n');
 const seen = new Set();
 assert.equal(lines.length, entries.length + 2);
 for (const [i, entry] of entries.entries()) {
  const key = entry.view + ' · ' + entry.en;
  assert.ok(!seen.has(key), 'Repeated improvement: ' + key);
  seen.add(key);
  assert.equal(lines[i + 1], JSON.stringify(entry) + (i === entries.length - 1 ? '' : ','));
 }
});

test('the list is dated, newest first and never in the future', () => {
 assert.ok(entries.length > 0);
 const today = new Date().toISOString().slice(0, 10);
 let previous = '9999-12-31';
 for (const {date} of entries) {
  assert.match(date, /^\d{4}-\d\d-\d\d$/);
  assert.equal(new Date(date).toISOString().slice(0, 10), date);
  assert.ok(date <= previous, date + ' is listed after ' + previous);
  assert.ok(date <= today, date + ' is in the future');
  previous = date;
 }
});

test('every entry has a short name in four languages', () => {
 for (const entry of entries) {
  // `highlight`, last on the line, announces the entry to a returning visitor.
  const {highlight, ...rest} = entry;
  assert.deepEqual(Object.keys(rest), ['date', 'view', 'en', 'fr', 'de', 'it']);
  assert.ok(highlight === undefined || (highlight === true && Object.keys(entry).at(-1) === 'highlight'));
  for (const lang of ['en', 'fr', 'de', 'it']) {
   const name = entry[lang];
   assert.equal(typeof name, 'string');
   assert.equal(name, name.trim());
   assert.ok(name.length > 2, entry.date + ' ' + lang + ' is empty');
   assert.ok(!/['"]|\.\.\.|…|\.$/.test(name), 'Use a name with typographic apostrophes: ' + name);
   // One line at 320 px.
   assert.ok(name.length <= 30, 'Shorten the name: ' + name);
  }
  // Swiss German spelling, as in the viewer.
  assert.ok(!entry.de.includes('ß'));
 }
});

test('every entry opens an existing view', () => {
 assert.ok(builtIn.includes('roofs') && builtIn.includes('panorama'));
 // Dated camera links are parsed and round-tripped in share-view.test.mjs.
 for (const {view, en} of entries) {
  if (view.startsWith('year/')) continue;
  assert.ok(views.has(view), en + ' links to the unknown view ' + view);
 }
});
