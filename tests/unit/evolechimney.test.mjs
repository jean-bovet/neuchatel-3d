import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

// The Évole chimney (#259): a white shaft around the surveyed one, with the
// same axis and top.
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {place, axis, top, foot, radius} = await server.ssrLoadModule('/src/places/evolechimney-place.ts');

const kit = new Kit({});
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
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
const [x0, , z0, x1, y1, z1] = manifest.buildings.find(b => b.id.startsWith('ID_D1686C5A')).bounds;

test('the shaft keeps the surveyed axis and top', () => {
 assert.ok(Math.abs(axis[0] - (x0 + x1) / 2) < 0.01 && Math.abs(axis[1] - (z0 + z1) / 2) < 0.01);
 assert.ok(Math.abs(top - y1) < 0.01);
 // The head ends 3 cm above the surveyed top, which it covers.
 assert.ok(Math.abs(Math.max(...always.points.map(p => p[1])) - y1) < 0.05);
 assert.ok(Math.abs(Math.min(...always.points.map(p => p[1])) - foot) < 0.01);
});

test('the surveyed shaft stays inside the drawn one', () => {
 const survey = Math.max(x1 - x0, z1 - z0) / 2;
 // Sixteen flat faces: the middle of a face is nearer the axis than its corners.
 for (let y = foot; y <= top - 1.4; y += 0.5)
  assert.ok(radius(y) * Math.cos(Math.PI / 16) > survey + 0.01, `${radius(y)} m at ${y} m`);
 assert.ok(Math.abs(radius(foot) - 2.1) < 1e-9 && Math.abs(radius(top - 1.4) - 1.52) < 1e-9);
 for (const [x, , z] of [...always.points, ...near.points])
  assert.ok(Math.hypot(x - axis[0], z - axis[1]) < 2.3, `(${x}, ${z}) is off the chimney`);
});

test('shaft and head are drawn at every distance, the fittings from near', () => {
 assert.equal(always.triangles, 128);
 assert.ok(near.triangles > 0 && near.triangles <= 900, `${near.triangles} triangles from near`);
});

test('the surveyed shell is white, without house windows', () => {
 const source = readFileSync('src/buildings/buildings.ts', 'utf8');
 const block = source.slice(source.indexOf("startsWith('ID_D1686C5A')"));
 assert.match(block.slice(0, 200), /seed\.fill\(-2, range\.firstVertex, end\)/);
 assert.match(block.slice(0, 200), /0xe6e4dc/);
});

test('it has a view, named in four languages', () => {
 const view = JSON.parse(readFileSync('src/stages.json', 'utf8')).find(row => row.id === 'evolechimney');
 assert.equal(view.name, 'Évole chimney');
 assert.equal(view.area, 'town');
 assert.ok(Math.hypot(view.target[0] - axis[0], view.target[2] - axis[1]) < 1);
 assert.ok(view.target[1] > foot && view.target[1] < top);
 const named = /'Évole chimney': \[\s*'[^']+',\s*'[^']+',\s*'[^']+'\s*\]/;
 assert.ok(named.test(readFileSync('src/app/locale.ts', 'utf8')), 'French, German and Italian names');
});
