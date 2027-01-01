import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

// Rue du Musée 1, the former Grand Hôtel Bellevue (#290): stone sides around
// the surveyed block, and a glazed floor where the survey has a hipped roof.
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {place, corners, ground, top} = await server.ssrLoadModule('/src/places/bellevue-place.ts');

/** Every drawn corner of a kit, near parts included, and its triangles. */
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
const kit = new Kit({});
place.draw(kit);
const near = drawn(kit);
const lite = new Kit({});
place.far(lite);
const far = drawn(lite);

// The surveyed wall corners: south, east, north and west.
const survey = [
 [275.16, 52.07],
 [295.33, 38.54],
 [282.09, 18.58],
 [261.78, 31.74]
];
const centre = [0, 1].map(i => survey.reduce((sum, p) => sum + p[i], 0) / 4);

test('the stone stands just outside the four surveyed corners', () => {
 corners.forEach((corner, i) => {
  const gap = Math.hypot(corner[0] - survey[i][0], corner[1] - survey[i][1]);
  assert.ok(gap > 0.2 && gap < 0.7, 'corner ' + i + ' is ' + gap.toFixed(2) + ' m from the survey');
  const out = Math.hypot(corner[0] - centre[0], corner[1] - centre[1]),
   wall = Math.hypot(survey[i][0] - centre[0], survey[i][1] - centre[1]);
  assert.ok(out > wall, 'corner ' + i + ' is outside');
 });
});

test('it keeps the surveyed ground and wall top, with a floor above', () => {
 assert.ok(Math.abs(ground - 2.09) < 0.02);
 assert.ok(Math.abs(top - 26.7) < 0.1);
 for (const {points} of [near, far]) {
  const heights = points.map(p => p[1]);
  assert.ok(Math.min(...heights) > ground - 1.5, 'nothing deep under the ground');
  const summit = Math.max(...heights);
  assert.ok(summit > top + 3 && summit < top + 5.5, 'the top floor and its roof reach ' + summit.toFixed(1) + ' m');
 }
});

test('nothing strays from the block', () => {
 // Half the diagonal, the reach of the roof and the cornice.
 for (const [x, , z] of near.points) assert.ok(Math.hypot(x - centre[0], z - centre[1]) < 20.5);
});

test('the far version is the same block with far fewer triangles', () => {
 assert.ok(far.triangles > 1500, far.triangles + ' triangles from far');
 assert.ok(far.triangles < 9000, far.triangles + ' triangles from far');
 assert.ok(near.triangles < 14000, near.triangles + ' triangles before the near parts');
});

test('the surveyed shell loses its house windows and its hipped roof', () => {
 const source = readFileSync('src/buildings/buildings.ts', 'utf8');
 const block = source.slice(
  source.indexOf("startsWith('ID_80CD4140')"),
  source.indexOf("startsWith('ID_80CD4140')") + 260
 );
 assert.match(block, /seed\.fill\(roof \? -7 : -3, range\.firstVertex, end\)/);
 assert.match(block, /position\.setY\(i, 26\.7\)/);
});

test('it has a view, named in four languages', () => {
 const view = JSON.parse(readFileSync('src/stages.json', 'utf8')).find(row => row.id === 'bellevue');
 assert.equal(view.name, 'Former Hôtel Bellevue');
 assert.equal(view.area, 'water');
 assert.ok(Math.hypot(view.target[0] - centre[0], view.target[2] - centre[1]) < 6);
 assert.ok(view.target[1] > ground && view.target[1] < top);
 const named = /'Former Hôtel Bellevue': \[\s*'[^']+',\s*'[^']+',\s*'[^']+'\s*\]/;
 assert.ok(named.test(readFileSync('src/app/locale.ts', 'utf8')), 'French, German and Italian names');
});
