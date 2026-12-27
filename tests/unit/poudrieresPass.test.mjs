import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3, Triangle} from 'three';
import {vauseyon, deckLevel} from '../../src/roads/vauseyon.ts';
import {poudrieresPass, poudrieresFloor, poudrieresCut} from '../../src/roads/poudrieresPass.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json'));
const mesh = poudrieresPass({height: () => 70}, () => {});
const floor = (x, z) => poudrieresFloor(x, 66, z);
function sample(points, visit) {
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   [a, b] = points[i];
  const n = Math.ceil(Math.hypot(a - x, b - z) * 5);
  for (let k = 0; k <= n; k++) visit(x + ((a - x) * k) / n, z + ((b - z) * k) / n);
 }
}

test('Poudrières has a continuous floor and ceiling along both mapped ways', () => {
 for (const id of [40760704, 279802166]) {
  let last;
  sample(roads.find(r => r.id === id).points, (x, z) => {
   const h = floor(x, z);
   assert.ok(Number.isFinite(h), [x, z].join());
   if (last !== undefined) assert.ok(Math.abs(h - last) < 0.025);
   last = h;
   // The uncovered last centimetres are outside the lined box.
   if (x < -1490.95 || (x > -1458.05 && z > 225) || z < 180.05) return;
   for (const sign of [-1, 1]) {
    const hits = new Raycaster(new Vector3(x, h + 1.8, z), new Vector3(0, sign, 0)).intersectObject(mesh);
    // Lamps sit 4 cm below the continuous soffit.
    assert.ok(
     hits.some(hit => Math.abs(hit.distance - (sign === 1 ? 0.75 : 1.8)) < 0.002),
     [x, z, sign].join()
    );
    assert.ok(hits[0].distance >= (sign === 1 ? 0.709 : 1.799));
   }
  });
 }
});

test('All three arms open onto the same landing without a wall across the turn', () => {
 for (const [x, z] of [
  [-1489, 222.65],
  [-1458.3, 227],
  [-1443.6, 181]
 ]) {
  const a = new Vector3(x, floor(x, z) + 1.8, z),
   b = new Vector3(-1465.97, 67.6, 226.84);
  assert.equal(new Raycaster(a, b.clone().sub(a).normalize(), 0, a.distanceTo(b)).intersectObject(mesh).length, 0);
 }
 for (const [x, z] of [
  [-1492, 222],
  [-1456, 226],
  [-1444, 178]
 ])
  assert.ok(poudrieresCut(x, z));
});

test('The Vauseyon slip road footings clear the full width of the north arm', () => {
 const walls = [];
 vauseyon({height: deckLevel}, (a, b, c, d) => {
  if (a[0] < -1440) walls.push([a, b, c], [a, c, d]);
 });
 assert.ok(walls.length);
 for (const offset of [-1.25, 0, 1.25]) {
  const start = new Vector3(-1443.11 + offset, 64.45, 180);
  for (const height of [0.05, 1.8, 2.54]) {
   const origin = start.clone().add(new Vector3(0, height, 0));
   const target = new Vector3(-1465.4 + offset, 65.8 + height, 225.5);
   const ray = new Raycaster(origin, target.clone().sub(origin).normalize()).ray;
   for (const points of walls) {
    const triangle = new Triangle(...points.map(p => new Vector3(...p)));
    const hit = ray.intersectTriangle(triangle.a, triangle.b, triangle.c, false, new Vector3());
    assert.ok(!hit || hit.z > 225.5, hit?.toArray().join());
   }
  }
 }
});

test('The north landing turns both ways below the upper road', () => {
 for (const x of [-1449, -1443.11, -1439]) {
  assert.equal(poudrieresFloor(x, 66.3, 177.5), 64.45);
  assert.equal(poudrieresFloor(x, 70.4, 177.5), undefined);
 }
});

test('Junction and motorway viaduct stay on the upper level, clear of both railway lines', () => {
 let crossings = 0;
 for (const id of [24515111, 24515110]) {
  sample(railFeatures.find(r => r.id === id).points, (x, z) => {
   assert.equal(floor(x, z), undefined);
   assert.equal(poudrieresCut(x, z), false);
  });
 }
 for (const r of roads) {
  if (!r.points.some(([x, z]) => x >= -1510 && x < -1430 && z >= 160 && z <= 240)) continue;
  if (['footway', 'steps', 'path'].includes(r.kind)) continue;
  sample(r.points, (x, z) => {
   if (floor(x, z) !== undefined) crossings++;
   assert.equal(poudrieresFloor(x, 70, z), undefined);
  });
 }
 assert.ok(crossings > 20);
 assert.equal(poudrieresCut(-1466, 226), false);
 assert.equal(poudrieresCut(-1454, 202), false);
});
