// Run with node --test tests/unit/share-view.test.mjs. No browser: the page
// address is a stand-in.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';

globalThis.document = {documentElement: {lang: 'en'}};
globalThis.location = {origin: 'https://city.example', pathname: '/'};
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const {viewLink, readView} = await server.ssrLoadModule('/src/app/shareView.ts').finally(() => server.close());

test('historical news opens the specified year and camera', () => {
 for (const {view} of JSON.parse(readFileSync('public/whats-new.json', 'utf8'))) {
  if (!view.startsWith('year/')) continue;
  const shot = readView('#' + view);
  assert.ok(shot?.year, view);
  assert.equal(new URL(viewLink(shot)).hash, '#' + view);
 }
});

const view = {
 position: [265, 150, 370],
 target: [15, 15, -15],
 fov: 46,
 date: '2026-06-21',
 hour: 15.5,
 weather: 'clear'
};
const hash = parts => '#v1/' + parts.join(',');
// The link of the picture in README.md.
const good = [265, 150, 370, 15, 15, -15, 46, 15.5, '2026-06-21', 'clear'];
const change = (index, value) => hash(good.map((part, i) => (i === index ? value : part)));

test('historical links stay within the reconstruction period', () => {
 for (const year of [1775, '1776.5', 2023, 9999])
  assert.equal(readView('#year/' + year + '/' + hash(good).slice(1)), undefined);
 // Today uses the ordinary modern camera link.
 assert.equal(viewLink({...view, year: 2023}), viewLink(view));
 for (let year = 1776; year < 2023; year++)
  assert.deepEqual(readView(new URL(viewLink({...view, year})).hash), {...view, year});
});

test('a link is short and reads back as the same view', () => {
 assert.equal(viewLink(view), 'https://city.example/' + hash(good));
 assert.deepEqual(readView(hash(good)), view);
 for (const other of [
  {...view, year: 1850},
  {...view, year: 1897},
  {...view, year: 1946},
  {...view, year: 1965},
  {...view, position: [-1234.5, 0.25, -99999.125], target: [-1200, 12.75, -99990], weather: 'haze'},
  {...view, fov: 5, hour: 0, date: '2024-02-29', weather: 'overcast'},
  {...view, fov: 150, hour: 23.95, date: '2026-12-31'},
  // Eight decimals are kept, enough for a hundredth of a millimetre.
  {...view, position: [265.12345678, 150.00000001, 370.5]}
 ])
  assert.deepEqual(readView(new URL(viewLink(other)).hash), other);
});

test('a link keeps eight decimals and no trailing zeros', () => {
 const link = viewLink({...view, position: [1 / 3, 2.5, 100], hour: 7.1});
 assert.equal(new URL(link).hash, '#v1/0.33333333,2.5,100,15,15,-15,46,7.1,2026-06-21,clear');
});

test('the camera stays 8 m to 25 km from what it looks at, inside 100 km', () => {
 const at = (x, a) => readView(hash([x, 0, 0, a, 0, 0, 46, 12, '2026-06-21', 'clear']));
 assert.ok(at(0, 8) && at(0, 25000) && at(-99999, -99000));
 assert.equal(at(0, 7.9), undefined);
 assert.equal(at(0, 0), undefined);
 assert.equal(at(0, 25001), undefined);
 assert.equal(at(100001, 100020), undefined);
});

test('anything else than a complete, plausible link is refused', () => {
 for (const [why, link] of [
  ['empty', ''],
  ['a named view', '#chateau'],
  ['another version', hash(good).replace('v1', 'v2')],
  ['a missing part', hash(good.slice(0, 9))],
  ['an extra part', hash([...good, 'clear'])],
  ['a word for a number', change(0, 'abc')],
  ['an empty number', change(1, '')],
  ['an exponent', change(2, '1e3')],
  ['seven digits', change(3, '1234567')],
  ['eleven decimals', change(4, '1.12345678901')],
  ['a space', change(5, ' 15')],
  ['a narrow lens', change(6, 4.9)],
  ['a wide lens', change(6, 151)],
  ['a negative hour', change(7, -1)],
  ['hour 24', change(7, 24)],
  ['30 February', change(8, '2026-02-30')],
  ['month 13', change(8, '2026-13-01')],
  ['a short date', change(8, '2026-6-21')],
  ['year 0999', change(8, '0999-06-21')],
  ['a date with a time', change(8, '2026-06-21T10:00')],
  ['unknown weather', change(9, 'storm')],
  ['weather in capitals', change(9, 'Clear')],
  ['a script', change(9, '<script>')],
  ['241 characters', change(9, 'clear').padEnd(241, ' ')]
 ])
  assert.equal(readView(link), undefined, why + ' was accepted');
});
