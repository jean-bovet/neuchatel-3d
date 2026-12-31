import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {sourceFloor, sourceOpening, sourcePass, sourcePath} from '../../src/roads/sourcePass.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;
function sample(a, b, check) {
 for (let j = 0; j <= 100; j++) check(a[0] + ((b[0] - a[0]) * j) / 100, a[1] + ((b[1] - a[1]) * j) / 100);
}

test('Chemin de la Source follows both trail bends and leaves the carriageways above intact', () => {
 const west = way(268434655),
  east = way(911155435),
  [a, b] = way(911155436);
 assert.deepEqual(west.at(-1), a);
 assert.deepEqual(east[0], b);
 assert.deepEqual(
  west.flatMap((_, i) => (sourcePath(268434655, i) ? [i] : [])),
  [25, 26]
 );
 assert.deepEqual(
  east.flatMap((_, i) => (i && sourcePath(911155435, i) ? [i] : [])),
  [1, 2]
 );
 const route = [...west.slice(-3), b, east[1], [-1550.905, -208.56]];
 let previous = 95.05;
 for (let i = 1; i < route.length; i++)
  sample(route[i - 1], route[i], (x, z) => {
   const h = sourceFloor(x, previous + 1.8, z);
   assert.ok(Math.abs(h - previous) < 0.09, [x, z, h]);
   previous = h;
  });
 assert.ok(Math.abs(previous - 90.06) < 0.001);
 for (const id of [862063459, 39752834]) {
  const points = way(id);
  for (let i = 1; i < points.length; i++)
   sample(points[i - 1], points[i], (x, z) => {
    assert.equal(sourceFloor(x, 94, z), undefined);
    assert.equal(sourcePath(id, i), false);
   });
 }
});

test('Both portals meet the approach floors and have a backed soffit beyond the near plane', () => {
 const faces = [];
 const mesh = sourcePass({height: () => 94.5}, (...p) => faces.push(p));
 const p = mesh.geometry.attributes.position;
 // The east mouth stands at the back wall of the recess under the deck.
 const [a, b] = way(911155436);
 for (const [x, z] of [a, [a[0] + (b[0] - a[0]) * 0.834, a[1] + (b[1] - a[1]) * 0.834]]) {
  const floor = sourceFloor(x, 92, z);
  const levels = [];
  for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < 0.84) levels.push(p.getY(i) - floor);
  assert.ok(levels.some(y => Math.abs(y - 2.6) < 0.001));
  for (let i = 0; i < p.count; i++)
   if (Math.abs(p.getY(i) - floor) < 0.001)
    assert.ok(
     faces.some(f => f.slice(0, 4).some(([a, h, b]) => Math.hypot(a - p.getX(i), h - floor, b - p.getZ(i)) < 0.001))
    );
  assert.ok(
   Array.from({length: p.count}, (_, i) => i).some(
    i => Math.hypot(p.getX(i) - x, p.getZ(i) - z) < 1.7 && p.getY(i) - floor > 2.8
   )
  );
 }
});

test('The east edge of the deck is exposed above a lowered bank', () => {
 const [x, z] = way(911155436)[1];
 // Along the edge, and out from it.
 const at = (u, d) => [x - 0.1359 * u + 0.9907 * d, z - 0.9907 * u - 0.1359 * d];
 assert.match(sourceOpening, /u=dot\(q,vec2\(-0\.1359,-0\.9907\)\).*if\(u>-8\.8&&u<13\.2&&d>0\.&&d<6\.\)discard/);
 for (const u of [-8, -3, 3, 8, 12.5]) {
  assert.equal(sourceFloor(at(u, 1)[0], 150, at(u, 1)[1]), 90);
  assert.equal(sourceFloor(at(u, -1)[0], 91.8, at(u, -1)[1]), 90);
  // The road and its verge stay on the deck.
  for (const d of [-0.5, -1, -2.5, -3]) assert.equal(sourceFloor(at(u, d)[0], 96.4, at(u, d)[1]), undefined);
  assert.equal(sourceFloor(at(u, 6.5)[0], 92, at(u, 6.5)[1]), undefined);
 }
 for (const u of [-9.5, 13.9]) assert.equal(sourceFloor(at(u, 5)[0], 92, at(u, 5)[1]), undefined);
 const faces = [];
 const ground = (a, b) => (0.9907 * (a - x) - 0.1359 * (b - z) > 0 ? 92 : 94.5);
 sourcePass({height: ground}, (...p) => faces.push(p));
 const corners = faces.flatMap(f => f.slice(0, 4));
 const along = ([a, , b]) => -0.1359 * (a - x) - 0.9907 * (b - z),
  out = ([a, , b]) => 0.9907 * (a - x) - 0.1359 * (b - z);
 // The fascia spans the whole length, from above the road verge to the soffit.
 for (const u of [-8.8, 13.2])
  for (const y of [94.65, 93.4])
   assert.ok(
    corners.some(p => Math.abs(along(p) - u) < 0.001 && Math.abs(out(p)) < 0.001 && Math.abs(p[1] - y) < 0.001)
   );
 // Five ribs lean from the low wall to the edge, clear of the path.
 const heads = corners.filter(p => Math.abs(out(p) + 0.15) < 0.001 && Math.abs(p[1] - 93.4) < 0.001);
 assert.deepEqual(
  [...new Set(heads.map(p => Math.round(along(p) * 10) / 10))].sort((a, b) => a - b),
  [-6.8, -6.4, -2.4, -2, 2, 2.4, 6.4, 6.8, 10.8, 11.2]
 );
 // Nothing of the deck rises above the road, and the lowered bank meets the old ground.
 assert.ok(corners.every(p => out(p) > 0.001 || out(p) < -2.61 || p[1] < 94.66));
 for (let k = 0; k <= 10; k++)
  assert.ok(
   corners.some(p => Math.abs(along(p) - (k * 2.2 - 8.8)) < 0.001 && Math.abs(out(p) - 6) < 0.001 && p[1] === 92)
  );
});
