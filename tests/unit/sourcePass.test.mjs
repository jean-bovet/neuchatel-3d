import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {sourceFloor, sourcePass, sourcePath} from '../../src/roads/sourcePass.ts';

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
 for (const [x, z] of way(911155436)) {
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
