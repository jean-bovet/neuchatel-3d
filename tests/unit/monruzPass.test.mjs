import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {monruz, monruzApproach, monruzFloor} from '../../src/roads/monruz.ts';
import {monruzPass, passRibbon, passDeck, passFloor, passOpening} from '../../src/roads/monruzPass.ts';

const g = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => g.roads.find(r => r.id === id);
const ground = {height: (x, z) => passDeck(x, z) ?? (x > 2415 ? 1.37 : -0.14)};
const faces = [];
const lining = monruzPass(g, ground, (a, b, c, d) => faces.push(...a, ...b, ...c, ...a, ...c, ...d));
const shell = new Mesh(
 new BufferGeometry().setAttribute('position', new Float32BufferAttribute(faces, 3)),
 new MeshBasicMaterial({side: DoubleSide})
);
const hits = (origin, direction, length) =>
 new Raycaster(origin, direction, 0, length).intersectObjects([shell, lining], false);
const [east, west] = way(1311531852).points;
const join = monruzApproach(way(1311531851)).points.at(-1);
const merge = way(1343526357).points[0];

test('Monruz trench meets the trimmed approach and keeps the slip clear', () => {
 monruz(g, ground, () => {});
 assert.equal(passFloor(join[0], 1, join[1]), monruzFloor(join[0], 1, join[1]));
 assert.deepEqual(
  g.roads
   .filter(passRibbon)
   .map(r => r.id)
   .sort(),
  [1311531851, 1343526357]
 );
 assert.equal(passOpening().match(/dot\(/g).length, 12);
 const [p, q] = way(61996778).points;
 for (let i = 0; i < 100; i++) {
  const x = p[0] + ((q[0] - p[0]) * i) / 100,
   z = p[1] + ((q[1] - p[1]) * i) / 100;
  assert.equal(passFloor(x, 2, z), undefined);
 }
 const path = [join, west, east, merge];
 for (let i = 1; i < path.length; i++) {
  const [x, z] = path[i - 1],
   [u, v] = path[i];
  for (let j = 0; j <= 100; j++) {
   const a = x + ((u - x) * j) / 100,
    b = z + ((v - z) * j) / 100,
    h = passFloor(a, 2, b);
   assert.ok(Number.isFinite(h));
   // Match the vertex precision at the outermost section planes.
   const hit = hits(new Vector3(Math.fround(a), h + 2, Math.fround(b)), new Vector3(0, -1, 0), 2.1)[0];
   assert.ok(hit && Math.abs(hit.point.y - h) < 0.04);
  }
 }
});

test('Monruz has a clear two-lane sightline and a separate deck on the service route', () => {
 for (const side of [-1, 1]) {
  const eye = new Vector3(2378 + side, 1.6, -1385.5 + side * 1.65);
  const aim = new Vector3(2413 + side, 1.6, -1408 + side * 1.65);
  assert.equal(hits(eye, aim.clone().sub(eye).normalize(), eye.distanceTo(aim)).length, 0);
 }
 const [[x, z], [u, v]] = way(47279613).points;
 for (let j = 0; j <= 20; j++) {
  const a = x + ((u - x) * j) / 20,
   b = z + ((v - z) * j) / 20;
  for (const y of [6.15, 7.95, 10]) assert.equal(passFloor(a, y, b), undefined);
  if (j === 20) continue; // North junction on the original terrain.
  const deck = passDeck(a, b);
  if (j <= 14) assert.equal(deck, 6.15);
  else assert.ok(deck >= 5.63 && deck < 6.15);
  const hit = hits(new Vector3(a, 8, b), new Vector3(0, -1, 0), 2.5)[0];
  assert.ok(hit && Math.abs(hit.point.y - deck) < 0.001);
 }
});
