import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ray, Vector3} from 'three';
import {hippAbutments, hippBridge, hippCut, hippDeck, hippFloor, hippPass, hippPath} from '../../src/roads/hippPass.ts';
import {railBeds, roadOffsets} from '../../src/roads/rail.ts';

const g = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => g.roads.find(r => r.id === id).points;
function height(x, z) {
 const {minX, minZ, columns, heights: h} = g.terrain;
 const a = (x - minX) / 20,
  b = (z - minZ) / 20,
  u = a % 1,
  v = b % 1;
 const k = Math.floor(a) + columns * Math.floor(b);
 return (
  (u + v < 1
   ? h[k] * (1 - u - v) + h[k + 1] * u + h[k + columns] * v
   : h[k + columns + 1] * (u + v - 1) + h[k + 1] * (1 - v) + h[k + columns] * (1 - u)) - 429
 );
}

test('Matthias-Hipp keeps both ballast shoulders, walls and bank clear of the full walk', () => {
 const triangles = [];
 function add(a, b, c) {
  if (hippCut(a[0], a[2])) triangles.push([a, b, c].map(p => new Vector3(...p)));
 }
 const face = (a, b, c, d) => {
  add(a, b, c);
  add(a, c, d);
 };
 const mesh = hippPass({height}, face);
 const bed = {positions: [], indices: [], colors: [], edges: []};
 railBeds(g, {height}, bed, roadOffsets, (a, b) => hippAbutments(a, b, face), hippBridge);
 for (const {positions, indices} of [
  bed,
  {positions: mesh.geometry.attributes.position.array, indices: mesh.geometry.index.array}
 ]) {
  const at = i => positions.slice(3 * indices[i], 3 * indices[i] + 3);
  for (let i = 0; i < indices.length; i += 3) add(at(i), at(i + 1), at(i + 2));
 }
 const [[x, z], [a, b]] = way(119830284);
 const up = new Vector3(0, 1, 0);
 for (let i = -30; i <= 130; i++) {
  for (const w of [-0.97, 0, 0.97]) {
   const u = x + ((a - x) * i) / 100 + w * 0.7766,
    v = z + ((b - z) * i) / 100 - w * 0.63;
   const h = hippFloor(u, 31, v);
   if (i < 0 || i > 100) {
    if (h === undefined) continue;
   } else assert.ok(Math.abs(h - 29.4 - 0.002 * i) < 0.002);
   const ray = new Ray(new Vector3(u, h + 0.01, v), up);
   const hits = triangles.map(t => ray.intersectTriangle(...t, false, new Vector3())).filter(Boolean);
   const space = Math.min(...hits.map(p => p.y - h));
   assert.ok(space > 2.648, [i, w, space].join());
   if (i > 0 && i < 100) assert.ok(space < 2.652);
   if (w && i > 0 && i < 100) {
    // Start a metre beyond an eye next to the wall. The inner face
    // is clipped here but the outside of the abutment must still show.
    const side = new Vector3(0.7766, 0, -0.63).multiplyScalar(Math.sign(w));
    const eye = new Vector3(u, h + 1.8, v).add(side);
    const look = new Ray(eye, side);
    assert.ok(
     triangles.some(t => {
      const hit = look.intersectTriangle(...t, false, new Vector3());
      return hit && hit.distanceTo(eye) < 0.5;
     })
    );
   }
  }
 }
 // Sight lines just inside both walls reach the other portal.
 for (const side of [-0.97, 0.97]) {
  const start = new Vector3(x + side * 0.7766, 31.2, z - side * 0.63);
  const direction = new Vector3(a - x, 0.2, b - z);
  const length = direction.length();
  const ray = new Ray(start, direction.normalize());
  for (const t of triangles) {
   const hit = ray.intersectTriangle(...t, false, new Vector3());
   assert.ok(!hit || hit.distanceTo(start) > length);
  }
 }
});

test('Matthias-Hipp connects both approaches and leaves the train and street above ground', () => {
 assert.ok(hippPath(119830283, 2) && !hippPath(119830283, 3));
 // The road and pavement own the first 3.5 m of the mapped link.
 assert.equal(hippFloor(2273.69, 31, -1493.13), undefined);
 let last = 29.09;
 for (const id of [119830289, 119830284, 119830283]) {
  const points = way(id);
  for (let j = 1; j < points.length && j <= 2; j++) {
   const [x, z] = points[j - 1],
    [a, b] = points[j];
   for (let i = id === 119830289 ? 54 : 0; i <= 100; i++) {
    const h = hippFloor(x + ((a - x) * i) / 100, last + 1.8, z + ((b - z) * i) / 100);
    assert.ok(Math.abs(h - last) < 0.05, [id, j, i, h].join());
    last = h;
   }
  }
 }
 assert.ok(Math.abs(last - 32.8) < 0.01);
 for (let i = -20; i <= 20; i++) {
  const x = 2267.72 + i / 10,
   z = -1501.55 - ((i / 10) * 39.96) / 38.58;
  assert.ok(hippDeck(x, z) > 33);
  assert.equal(hippFloor(x, 33, z), undefined);
 }
 assert.equal(hippFloor(2277.82, 31, -1500.59), undefined);
});

test('The replacement banks meet the original grid under both streets', () => {
 const triangles = [];
 hippPass({height}, (a, b, c, d) => {
  for (const t of [
   [a, b, c],
   [a, c, d]
  ])
   triangles.push(t.map(p => new Vector3(...p)));
 });
 const down = new Vector3(0, -1, 0);
 for (const id of [37300260, 47279782]) {
  const points = way(id);
  for (let j = 1; j < points.length; j++) {
   const [a, b] = points[j - 1],
    [c, d] = points[j],
    length = Math.hypot(c - a, d - b);
   for (let s = 0; s < length; s += 0.25)
    for (const w of [-3, 0, 3]) {
     const x = a + ((c - a) * s + (d - b) * w) / length,
      z = b + ((d - b) * s - (c - a) * w) / length;
     if (!hippCut(x, z)) continue;
     const ray = new Ray(new Vector3(x, 50, z), down);
     const hits = triangles.map(t => ray.intersectTriangle(...t, false, new Vector3())).filter(Boolean);
     const surface = Math.max(...hits.map(p => p.y));
     assert.ok(Math.abs(surface - height(x, z)) < 0.115, [id, x, z, surface].join());
    }
  }
 }
});
