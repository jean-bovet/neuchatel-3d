import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Object3D, Raycaster, ShaderLib, Vector3} from 'three';
import {
 gradeUniversity,
 universityFloor,
 universityOpen,
 universityOpening,
 universityPass,
 universityPath,
 universitySheet
} from '../../src/roads/universityPass.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;
const faces = [],
 lift = [];
const mesh = universityPass({height: () => 4.4}, (...p) => {
 const [x, , z] = p[0];
 ((x - 719.94) * 0.546 + (z + 365.41) * 0.838 < -37 ? lift : faces).push(p);
});
// Metres along the avenue and across it from the node below the south stair.
const at = (u, y, v) => new Vector3(719.94 + u * 0.838 + v * 0.546, y, -365.41 - u * 0.546 + v * 0.838);
function sample(points, visit) {
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   [a, b] = points[i];
  const n = Math.ceil(Math.hypot(a - x, b - z) * 5);
  for (let k = 0; k <= n; k++) visit(x + ((a - x) * k) / n, z + ((b - z) * k) / n);
 }
}

test('Université keeps one level floor and soffit along all six mapped ways', () => {
 for (const id of [27350418, 85876746, 823217738, 823217739, 823217740, 823217742])
  sample(way(id), (x, z) => {
   assert.equal(universityFloor(x, 3.35, z), 1.55, [id, x, z].join());
   const eye = new Vector3(x, 3.35, z);
   const down = new Raycaster(eye, new Vector3(0, -1, 0)).intersectObject(mesh)[0],
    up = new Raycaster(eye, new Vector3(0, 1, 0)).intersectObject(mesh)[0];
   assert.ok(Math.abs(down.distance - 1.8) < 0.002, [id, x, z].join());
   // Lamps hang 3 cm below the soffit and the hall is 60 cm higher.
   assert.ok(up.distance > 0.76 && up.distance < 1.401, [id, x, z, up.distance].join());
  });
});

test('The ramp and both stairs meet the corridor without a step in the camera floor', () => {
 for (const [id, top] of [
  [865754566, 4.36],
  [85876747, 5.05],
  [823217741, 5.2]
 ]) {
  let last,
   high = 0;
  sample(way(id), (x, z) => {
   const h = universityFloor(x, 9, z);
   if (h === undefined) return;
   if (last !== undefined) assert.ok(Math.abs(h - last) < 0.13, [id, x, z].join());
   high = Math.max(high, (last = h));
  });
  // The mapped south stair leaves its surveyed well just below the head.
  assert.ok(Math.abs(high - top) < 0.1, [id, high].join());
 }
 // Under each lintel the walking camera continues at corridor level.
 for (const [u, v] of [
  [-1.5, 17.5],
  [3, -1.2],
  [6.5, -32.3]
 ]) {
  const p = at(u, 3.35, v);
  assert.ok(universityFloor(p.x, p.y, p.z) < 1.6);
 }
});

test('Cameras and vehicles above the covered parts stay on the surface', () => {
 for (const id of [321474664, 995411455, 1554388326, 33282379, 27350417, 57688752])
  sample(way(id), (x, z) => {
   if (!universityOpen(x, z)) assert.equal(universityFloor(x, 6.8, z), undefined, [id, x, z].join());
  });
 // The corridor passes below the upper steps of the north stair.
 const p = at(1, 0, -32.3);
 assert.equal(universityFloor(p.x, 3.35, p.z), 1.55);
 assert.ok(universityFloor(p.x, 7, p.z) > 4.6);
});

test('Every branch is open to the corridor and closed to the ground around it', () => {
 for (const [a, b] of [
  [at(0, 3.35, -1.2), at(3.5, 3.35, -1.2)],
  [at(0, 3.35, -27.3), at(9, 3.35, -27.3)],
  [at(9, 3.35, -27.3), at(9, 3.35, -32.3)],
  [at(9, 3.35, -32.3), at(6, 3.35, -32.3)],
  [at(-1.5, 3.35, 10), at(-1.5, 3.35, 20)],
  [at(-0.5, 3.35, -45), new Vector3(691.28, 3.35, -408.25)],
  [new Vector3(691.28, 3.35, -408.25), new Vector3(689.6, 3.35, -425)]
 ])
  assert.equal(new Raycaster(a, b.clone().sub(a).normalize(), 0, a.distanceTo(b)).intersectObject(mesh).length, 0);
 for (const [a, b] of [
  [at(0, 3.35, -10), at(5, 3.35, -10)],
  [at(0, 3.35, -10), at(-5, 3.35, -10)],
  [at(9, 3.35, -30), at(13, 3.35, -30)],
  [new Vector3(689.6, 3.35, -425), new Vector3(689.6, 3.35, -431)]
 ])
  assert.equal(new Raycaster(a, b.clone().sub(a).normalize(), 0, a.distanceTo(b)).intersectObject(mesh).length, 1);
});

test('The survey grid is levelled beside the three cuts only', () => {
 const t = JSON.parse(readFileSync('public/data/terrain-core.json')).terrain;
 const before = t.heights.slice();
 gradeUniversity(t);
 let changed = 0;
 t.heights.forEach((h, i) => {
  if (h === before[i]) return;
  changed++;
  const x = t.minX + 4 * (i % t.columns),
   z = t.minZ + 4 * Math.floor(i / t.columns);
  assert.ok(universityOpen(x, z, 5.7), [x, z].join());
  assert.ok(h > before[i] && h > 433.25 && h < 434.25);
 });
 assert.equal(changed, 30);
});

test('Openings, exposed faces and replaced paths match the cuts', () => {
 assert.equal(universityOpening.split('q.x>').length, 4);
 for (const [u, v, open] of [
  [-1.5, 40, true],
  [6, -1.2, true],
  [3, -32.3, true],
  [0, -13, false],
  [-1.5, 15, false],
  [9, -30, false]
 ]) {
  const p = at(u, 0, v);
  assert.equal(universityOpen(p.x, p.z), open, [u, v].join());
 }
 for (const quad of faces)
  for (const [x, y, z] of quad.slice(0, 4)) {
   assert.ok(y > 1.549 && y < 6.7, [x, y, z].join());
   assert.ok(universityOpen(x, z, 2), [x, y, z].join());
  }
 assert.ok(faces.length > 250 && faces.length < 420, String(faces.length));
 assert.deepEqual(
  roads.filter(r => universityPath(r.id)).map(r => r.id),
  [85876747, 823217741, 865754566]
 );
 assert.equal(universityPath(), false);
});

test('Fun’ambule entrance stays above the subway and clear of the stair and surface routes', () => {
 const points = lift.flatMap(q => q.slice(0, 4));
 for (const [x, y, z] of points) {
  assert.ok(y >= 3.75 && y <= 8.06);
  assert.ok(!universityOpen(x, z, 3));
 }
 for (const [x, z] of [
  [699.545, -400.067],
  [701.701, -398.208],
  [703.572, -399.463],
  [704.059, -403.096]
 ])
  assert.ok(points.some(([a, , b]) => Math.hypot(a - x, b - z) < 0.08));
 const front = points.filter(([, y]) => y > 6.6);
 assert.ok(front.some(([x, , z]) => Math.hypot(x - 698.95, z + 399.79) < 0.15));
 for (const road of roads) {
  if (road.tunnel || !road.points.some(([x, z]) => Math.hypot(x - 702, z + 400) < 40)) continue;
  sample(road.points, (x, z) => {
   const u = (x - 719.94) * 0.838 - (z + 365.41) * 0.546,
    v = (x - 719.94) * 0.546 + (z + 365.41) * 0.838;
   assert.ok(u < -0.72 || u > 9.28 || v < -42.24 || v > -35.46, String(road.id));
  });
 }
});

test('The contact shading pass cuts the paving sheet over the same openings', () => {
 const sheet = universitySheet(new Object3D()),
  contact = sheet.userData.contactNormals,
  shader = {...ShaderLib.normal};
 // Otherwise the pass replaces it with its own material, which has no holes.
 assert.equal(contact.allowOverride, false);
 contact.onBeforeCompile(shader);
 assert.ok(shader.vertexShader.includes('metres=(modelMatrix*vec4(position,1.)).xz;'));
 assert.ok(shader.fragmentShader.includes(universityOpening + '\n#include <clipping_planes_fragment>'));
});
