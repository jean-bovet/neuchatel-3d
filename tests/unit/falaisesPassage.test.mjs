import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {
 falaisesCut,
 falaisesFloor,
 falaisesGround,
 falaisesPassage,
 falaisesPatch
} from '../../src/roads/falaisesPassage.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;
// The headwalls go to the shared batch. Collect them to test the openings.
const quads = [];
const lining = falaisesPassage({height: () => 10}, (a, b, c, d) => quads.push(...a, ...b, ...c, ...a, ...c, ...d));
const headwalls = new Mesh(new BufferGeometry(), new MeshBasicMaterial({side: DoubleSide}));
headwalls.geometry.setAttribute('position', new Float32BufferAttribute(quads, 3));
const hit = (p, dy) => new Raycaster(p, new Vector3(0, dy, 0)).intersectObject(lining)[0];
// Both mapped lanes under the cover, then the single lane that leaves it.
const lanes = [
 [...way(40388446), way(1394048674)[1]],
 [...way(40388444), way(1394048674)[1]]
];

test('Nid-du-Crô carries both lanes on one floor under a closed lining', () => {
 for (const [i, points] of lanes.entries())
  for (let n = 1; n < points.length; n++) {
   const [a, b] = points[n - 1],
    [c, d] = points[n],
    length = Math.hypot(c - a, d - b);
   for (let s = 0; s <= length; s += 0.5)
    for (const u of i ? [-2, 0, 2] : [-3.4, 0, 3.4]) {
     const x = a + ((c - a) * s) / length - ((d - b) * u) / length,
      z = b + ((d - b) * s) / length + ((c - a) * u) / length;
     const h = falaisesFloor(x, 4, z);
     assert.ok(h > 2.6 && h < 3.2, `floor at ${x}, ${z}`);
     // The drawn floor is flat between its stations, the camera floor twists.
     assert.ok(Math.abs(hit(new Vector3(x, h + 2, z), -1).point.y - h) < 0.02);
     const roof = hit(new Vector3(x, h + 2, z), 1).point.y - h;
     assert.ok(roof > 4.8 && roof < 5.4);
     // The roundabout and its arms stay on the ground above.
     assert.equal(falaisesFloor(x, 9.5, z), undefined);
    }
  }
 assert.equal(falaisesFloor(2118, 4, -960), undefined);
 assert.equal(falaisesFloor(2124, 4, -1003), undefined);
 assert.equal(falaisesFloor(2109, 4, -982), undefined);
 assert.equal(lining.name, 'Nid-du-Crô · Falaises');
});

test('Nid-du-Crô is clear from one trench to the other, both ways', () => {
 const north = new Vector3(2125.5, 4.3, -1005);
 for (const x of [2112.6, 2114.6, 2117.6]) {
  const south = new Vector3(x, 3.9, -960);
  for (const [from, to] of [
   [south, north],
   [north, south]
  ]) {
   const ray = new Raycaster(from, to.clone().sub(from).normalize(), 0, from.distanceTo(to));
   assert.equal(ray.intersectObjects([lining, headwalls]).length, 0);
  }
 }
 // The headwalls still close the trench beside and above each mouth.
 for (const [x, y, z] of [
  [2111.5, 5, -965],
  [2125, 5, -965],
  [2118, 9, -965],
  [2131, 5, -1002],
  [2124, 9.5, -1002]
 ]) {
  const ray = new Raycaster(new Vector3(x, y, z), new Vector3(0, 0, z > -980 ? -1 : 1), 0, 8);
  assert.ok(ray.intersectObject(headwalls).length);
 }
});

test('Nid-du-Crô opens the ground only at the two mouths', () => {
 const {minX, minZ, depth, rows, columns} = falaisesPatch,
  step = depth / (rows - 1);
 const open = [];
 for (let j = 0; j < rows - 1; j++)
  for (let i = 0; i < columns - 1; i++) if (falaisesCut(minX + i * step, minZ + j * step)) open.push([i, j]);
 assert.equal(open.length, 20);
 assert.deepEqual([...new Set(open.map(([, j]) => j))], [17, 40]);
 // A merged rectangle that reaches a mouth is refused as a whole.
 assert.ok(falaisesCut(minX + 20 * step, minZ + 38 * step, 7, 3));
 assert.ok(!falaisesCut(minX + 20 * step, minZ + 37 * step, 7, 3));
 // Every open square lies inside the lining and under the camera floor.
 for (const [i, j] of open) assert.ok(falaisesFloor(minX + (i + 0.5) * step, 4, minZ + (j + 0.5) * step) !== undefined);
 // The floor of each trench reaches its mouth, and the plateau stays between.
 assert.ok(Math.abs(falaisesGround(2118, -970, 10, () => 10) - 2.67) < 0.03);
 assert.ok(Math.abs(falaisesGround(2124, -995, 10, () => 10) - 3) < 0.03);
 assert.equal(
  falaisesGround(2118, -982, 10, () => 10),
  10
 );
});
