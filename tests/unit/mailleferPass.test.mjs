import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {mailleferCut, mailleferFloor, mailleferPass, mailleferSteps} from '../../src/roads/mailleferPass.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;

function sample(points, visit) {
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   [a, b] = points[i];
  const steps = Math.max(1, Math.ceil(Math.hypot(a - x, b - z) * 10));
  for (let k = 0; k <= steps; k++) visit(x + ((a - x) * k) / steps, z + ((b - z) * k) / steps);
 }
}

test('Maillefer camera descends from Amandiers, crosses both landings and climbs the opposite flight', () => {
 assert.deepEqual(mailleferSteps, [169825401, 169825391]);
 let h = 46.63;
 sample([...way(169825401), ...way(169825389), ...way(169825391).toReversed()], (x, z) => {
  const next = mailleferFloor(x, h + 1.8, z);
  assert.ok(Math.abs(next - h) < 0.05, [x, z, h, next].join(','));
  h = next;
 });
 assert.ok(Math.abs(h - 46.43) < 0.01);
});

test('Both tracks and the upper streets keep the surface floor', () => {
 for (const points of [
  way(31775406),
  way(40704992),
  ...railFeatures.filter(r => [507897169, 507897170].includes(r.id)).map(r => r.points)
 ]) {
  sample(points, (x, z) => assert.equal(mailleferFloor(x, 46.2, z), undefined));
 }
 assert.equal(mailleferFloor(-1906.6, 45, 704), 43.15);
 assert.equal(mailleferFloor(-1906.6, 46, 704), undefined);
});

test('Maillefer sightline clears both portals and all 42 risers remain open to the sky', () => {
 const vertices = [];
 let risers = 0;
 const tunnel = mailleferPass({height: () => 46.3}, (a, b, c, d) => {
  vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
  if (a[1] === b[1] && c[1] - a[1] > 0.15 && c[1] - a[1] < 0.18) risers++;
 });
 assert.equal(risers, 42);
 const surfaces = new Mesh(
  new BufferGeometry().setAttribute('position', new Float32BufferAttribute(vertices, 3)),
  new MeshBasicMaterial({side: DoubleSide})
 );
 const hits = (origin, dir, far) => new Raycaster(origin, dir, 0, far).intersectObjects([tunnel, surfaces]);
 const [a, b] = way(169825389).map(([x, z]) => new Vector3(x, 45, z));
 const direction = b.clone().sub(a).normalize();
 for (const from of [a, b]) {
  assert.equal(hits(from, from === a ? direction : direction.clone().negate(), a.distanceTo(b)).length, 0);
 }
 const middle = a.clone().lerp(b, 0.5);
 assert.ok(Math.abs(hits(middle, new Vector3(0, 1, 0), 2)[0].point.y - 45.7) < 0.001);
 for (const id of mailleferSteps)
  sample(way(id), (x, z) => {
   const cell = v => (Math.floor((v * 7) / 20) * 20) / 7;
   assert.ok(mailleferCut(cell(x + 1910) - 1910, cell(z - 690) + 690));
   const top = hits(new Vector3(x, 50, z), new Vector3(0, -1, 0), 10)[0];
   assert.ok(Math.abs(top.point.y - mailleferFloor(x, 45, z)) < 0.2);
  });
});
