import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import test from 'node:test';

const near = JSON.parse(readFileSync('src/places/near.json', 'utf8'));
const views = JSON.parse(readFileSync('src/stages.json', 'utf8'));
const index = readFileSync('src/places/index.ts', 'utf8');
const radius = Number(/export const nearbyRadius = (\d+);/.exec(index)[1]);
const [camera, aim] = /export const phoneOpening: Required<View> = \{position: (\[[^\]]+\]), target: (\[[^\]]+\])/
 .exec(readFileSync('src/app/views.ts', 'utf8'))
 .slice(1, 3)
 .map(list => JSON.parse(list));
const minus = (a, b) => a.map((n, i) => n - b[i]);
const dot = (a, b) => a.reduce((sum, n, i) => sum + n * b[i], 0);
// Metres from a view target to the opening phone camera, and to the line a
// pinch straight in follows from that camera to the point it looks at.
function distances(id) {
 const {target} = views.find(view => view.id === id);
 const line = minus(aim, camera),
  offset = minus(target, camera);
 const along = Math.max(0, Math.min(1, dot(offset, line) / dot(line, line)));
 return {
  camera: Math.hypot(...offset),
  line: Math.hypot(
   ...minus(
    offset,
    line.map(n => n * along)
   )
  )
 };
}
// The options of each place, read from its one declaration.
function keys(source) {
 const text = source.replace(/\/\/.*$/gm, '');
 const found = [];
 let depth = 0,
  entry = true;
 for (let i = text.indexOf('{', text.indexOf('export const place: Place = ')); i < text.length; i++) {
  const c = text[i];
  if ('({['.includes(c)) depth++;
  else if (')}]'.includes(c)) {
   if (--depth === 0) break;
  } else if (depth === 1 && c === ',') entry = true;
  else if (depth === 1 && entry && /\w/.test(c)) {
   found.push(/^\w+/.exec(text.slice(i))[0]);
   entry = false;
  }
  if (depth === 1 && c === '{') entry = true;
 }
 return found;
}
const options = Object.fromEntries(
 readdirSync('src/places')
  .filter(name => name.endsWith('-place.ts'))
  .map(name => [name.slice(0, -9), keys(readFileSync('src/places/' + name, 'utf8'))])
);
// Clear of the viewer's own radius with room for its 18 m of hysteresis.
const clear = 200;
// Listed in #269, before the line was measured. A pinch straight in from the
// opening view already fetches the nearby file for it.
const earlier = ['treille'];

test('every place that loads on approach has a view and is listed in order', () => {
 assert.deepEqual(near, [...new Set(near)].sort());
 for (const id of near) {
  assert.ok(
   views.some(view => view.id === id),
   id + ' needs a view'
  );
  assert.deepEqual(options[id], ['draw'], id);
 }
});

test('opening the phone view needs no nearby place', () => {
 assert.equal(radius, 185);
 for (const id of near) {
  const from = distances(id);
  assert.ok(from.camera >= radius, `${id} is ${from.camera.toFixed(0)} m from the opening phone camera`);
  if (!earlier.includes(id))
   assert.ok(from.line >= clear, `${id} is ${from.line.toFixed(0)} m from the opening phone view line`);
 }
 for (const id of earlier) assert.ok(distances(id).line < clear, id + ' no longer needs its exception');
});

test('a draw-only place with a view stays in the startup script only beside the opening phone view', () => {
 const startup = Object.keys(options).filter(
  id => options[id].join() === 'draw' && !near.includes(id) && views.some(view => view.id === id)
 );
 assert.ok(startup.length);
 for (const id of startup) assert.ok(distances(id).line < clear, id + ' is far enough to load on approach');
});
