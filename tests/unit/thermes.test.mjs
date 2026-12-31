import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

// The garden over the Roman baths of Serrières (#259): a wall, gravel beds
// and a panel. No Roman wall and no shelter: the evidence shows neither.
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {place, wall, panel} = await server.ssrLoadModule('/src/places/thermes-place.ts');

const ground = 7;
const kit = new Kit({});
kit.height = () => ground;
place.draw(kit);
/** Every drawn corner of a kit, and its triangles. */
function drawn(k) {
 const points = [];
 let triangles = 0;
 for (const batch of Object.values(k?.batches ?? {})) {
  const geometry = batch.build();
  if (!geometry) continue;
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) points.push([p.getX(i), p.getY(i), p.getZ(i)]);
  triangles += geometry.index.count / 3;
 }
 return {points, triangles};
}
const always = drawn(kit),
 near = drawn(kit.close);
// OpenStreetMap node 4599807978, the archaeological site, in model metres.
const site = [-1751.2, 924.9];

test('the garden lies around the mapped site', () => {
 for (const [x, , z] of [...always.points, ...near.points])
  assert.ok(Math.hypot(x - site[0], z - site[1]) < 19, `(${x}, ${z}) is off the garden`);
 // The wall follows the two streets round the west tip, in eleven pieces.
 assert.equal(wall.length, 12);
 assert.ok(Math.min(...wall.map(([x]) => x)) < -1764 && wall[0][1] < 912 && wall.at(-1)[1] > 940);
});

test('nothing stands higher than a parapet: no Roman wall, no shelter', () => {
 const top = Math.max(...[...always.points, ...near.points].map(p => p[1]));
 assert.ok(top < ground + 1.5, `${top - ground} m above the ground`);
 assert.equal(kit.ground, undefined, 'the gravel is not paving');
});

test('the panel is a board 3.8 m long, without lettering', () => {
 const [[a, b], [c, d]] = panel;
 assert.ok(Math.abs(Math.hypot(a - c, b - d) - 3.77) < 0.01);
 assert.equal(place.signs, undefined);
 // Its plain red title bar is the only part kept for near views.
 assert.equal(near.triangles, 12);
});

test('it is small', () => {
 assert.ok(always.triangles <= 400, `${always.triangles} triangles at every distance`);
});

test('it has a view, named in four languages', () => {
 const view = JSON.parse(readFileSync('src/stages.json', 'utf8')).find(row => row.id === 'thermes');
 assert.equal(view.name, 'Roman baths of Serrières');
 assert.equal(view.area, 'town');
 assert.ok(Math.hypot(view.target[0] - site[0], view.target[2] - site[1]) < 4);
 const named = /'Roman baths of Serrières': \[\s*'[^']+',\s*'[^']+',\s*'[^']+'\s*\]/;
 assert.ok(named.test(readFileSync('src/app/locale.ts', 'utf8')), 'French, German and Italian names');
});
