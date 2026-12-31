import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {
 gradeSerrieres,
 serrieresCut,
 serrieresFloor,
 serrieresTunnel,
 serrieresApproach
} from '../../src/roads/serrieresTunnel.ts';

const g = JSON.parse(readFileSync('public/data/geography.json'));
const road = id => g.roads.find(r => r.id === id);
const faces = [];
const mesh = serrieresTunnel(g, {height: () => 9}, (a, b, c, d) => faces.push(...a, ...b, ...c, ...a, ...c, ...d));
const down = new Vector3(0, -1, 0);
const up = new Vector3(0, 1, 0);

test('Each portal closes the corners above the lanes and keeps the lanes clear', () => {
 const geo = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(faces, 3));
 const portals = new Mesh(geo, new MeshBasicMaterial({side: DoubleSide}));
 for (const [x, y, z, sign] of [
  [-2870 - 20 / 7, 1.15, 1258.3, -1],
  [-2870 - 20 / 7, 1.15, 1272.74, -1],
  [-1850 - 60 / 7, 2.43, 1014.91, 1],
  [-1850 - 60 / 7, 2.43, 1025.44, 1]
 ])
  for (const side of [-1, 1]) {
   const hit = (u, h) =>
    new Raycaster(new Vector3(x + sign * 0.2, y + h, z + u * side), new Vector3(-sign, 0, 0), 0, 0.4).intersectObject(
     portals
    );
   assert.ok(hit(4, 4.8).length);
   assert.equal(hit(3.5, 2).length, 0);
  }
});

test('Both A5 decks climb to a summit, clear the roof and bend out of sight', () => {
 for (const id of [139016170, 139016176]) {
  const p = road(id)
   .points.slice()
   .sort((a, b) => a[0] - b[0]);
  let previous = 1.15,
   peak = 0;
  for (let i = 1; i < p.length; i++) {
   const [x, z] = p[i - 1],
    [a, b] = p[i];
   for (let j = 0; j < 12; j++) {
    const v = new Vector3(x + ((a - x) * j) / 12, previous + 2, z + ((b - z) * j) / 12);
    if (v.x <= -2872.85 || v.x >= -1858.58) continue;
    v.z += 1.5; // Sample the lane clear of the centre paint.
    const h = serrieresFloor(v.x, v.y, v.z);
    assert.ok(Math.abs(h - previous) < 0.15);
    assert.ok(Math.abs(new Raycaster(v, down).intersectObject(mesh)[0].point.y - h) < 0.01);
    assert.ok(new Raycaster(v, up).intersectObject(mesh)[0].point.y - h >= 5);
    peak = Math.max(h, peak);
    previous = h;
   }
  }
  assert.ok(peak > 6 && previous < 2.6);
  const [x, z] = p[1],
   [a, b] = p.at(-2);
  const ray = new Raycaster(new Vector3(x, 4, z), new Vector3(a - x, 0, b - z).normalize());
  assert.ok(ray.intersectObject(mesh)[0].distance < 100);
 }
});

test('Both east lips meet the measured pavement and descend to the same low point', () => {
 const east = -1850 - 60 / 7;
 for (const [z, survey, slope] of [
  [1014.91, 431.447, 0.17],
  [1025.44, 431.417, 0.16]
 ]) {
  const deck = d => serrieresFloor(east + d, 3, z + slope * d);
  assert.ok(Math.abs(deck(0) + 429 - survey) < 0.02);
  assert.ok(Math.abs(deck(-56) - 0.05) < 0.001);
  for (let d = -56; d < 5; d += 0.25) assert.ok(Math.abs(deck(d + 0.25) - deck(d)) < 0.011);
  // The first two grid rows carry the five metre join. The camera
  // leaves the cut at the underlying ground level of the open road.
  for (let i = 1; i <= 12; i++) {
   const d = (i * 20) / 7;
   const p = new Float32Array([east + d, 4, z + slope * d]);
   gradeSerrieres(p);
   assert.ok(Math.abs(p[1] - deck(5) - Math.max(0, d - 40 / 7) * 0.045) < 0.001);
  }
 }
});

test('The crest supports the path and the upper level at Quai Jeanrenaud stays independent', () => {
 for (const [x, z] of [
  [-1862.79, 1014.05],
  [-1865.59, 1024.18],
  [-1933.46, 998.27]
 ]) {
  const floor = serrieresFloor(x, 2, z);
  assert.ok(floor >= 0.05 && floor < 2.43);
  assert.equal(serrieresFloor(x, 10, z), undefined);
 }
 assert.equal(serrieresApproach(road(317253539)), road(317253539));
 const p = new Float32Array([-1858.57, 5, 1015, -1870, 11, 1024, -2872.86, 1, 1273]);
 gradeSerrieres(p);
 assert.ok(p[1] > 7.2 && p[4] === 11 && p[7] > 6.5);
 assert.ok(serrieresCut(-1858.57, 1010));
 assert.ok(serrieresCut(-2890, 1250, 7, 7));
 assert.ok(!serrieresCut(-1861.43, 1010));
});
