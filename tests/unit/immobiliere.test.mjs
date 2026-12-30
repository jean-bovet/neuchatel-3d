import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {immobiliere, immobiliereCut, immobiliereFloor, immobilierePath} from '../../src/roads/immobiliere.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;
const floor = ([x, z], y) => immobiliereFloor(x, y, z);

test('Immobilière joins both walking approaches without taking the service road or either rail', () => {
 const route = [1218245281, 111648400, 111648398];
 assert.deepEqual(
  roads
   .filter(r => immobilierePath(r.id))
   .map(r => r.id)
   .sort(),
  [111648398, 1218245281]
 );
 let previous = 43;
 for (const id of route) {
  const [[x, z], [a, b]] = way(id);
  for (let i = 0; i <= 100; i++) {
   const point = [x + ((a - x) * i) / 100, z + ((b - z) * i) / 100];
   if (point[1] > -298) continue;
   const h = floor(point, previous + 1.8);
   assert.ok(Math.abs(h - previous) < 0.1, point + ' at ' + h);
   previous = h;
  }
 }
 assert.ok(Math.abs(previous - 47.14) < 0.02);
 assert.equal(floor(way(1218245281)[0], 44.4), undefined);
 for (const id of [26253736, 580054976]) {
  const points = railFeatures.find(r => r.id === id).points;
  for (let i = 1; i < points.length; i++) {
   const [x, z] = points[i - 1],
    [a, b] = points[i];
   for (let k = 0; k <= 100; k++)
    assert.equal(floor([x + ((a - x) * k) / 100, z + ((b - z) * k) / 100], 47.9), undefined);
  }
 }
});

test('Both openings retain pedestrian clearance under the uncut railway crest', () => {
 assert.equal(immobiliereCut(-310, -306), true);
 assert.equal(immobiliereCut(-314, -322), true);
 assert.equal(immobiliereCut(-314, -314), false);
 const faces = [];
 const mesh = immobiliere({height: () => 47.9}, (...p) => faces.push(p));
 const positions = mesh.geometry.getAttribute('position');
 for (let i = 0; i < 4; i++) {
  assert.ok(Math.abs(positions.getY(i + 4) - positions.getY(i) - 2.65) < 0.001);
  assert.ok(positions.getY(i + 4) < 47.5);
 }
 assert.equal(faces.filter(([a, b, c]) => a[1] === b[1] && Math.abs(c[1] - a[1] - 1.99 / 12) < 0.001).length, 12);
 // The rail stays on the retaining-wall side, leaving the centre clear.
 const rail = faces.filter(face => face[4].getHex() === 0x393e40).flatMap(face => face.slice(0, 4));
 assert.ok(rail.length && Math.max(...rail.map(p => p[1])) - Math.min(...rail.map(p => p[1])) > 2.3);
 for (const [x, , z] of rail) assert.ok((x + 313.03) * 0.497 + (z + 319.73) * 0.868 < -0.7);
});
