import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);

// Point on the centreline, direction of the footway, swissALTI3D height above
// 429 m LN02 (2021, 0.5 m grid, median within 0.5 m) and the 20 m ground there.
const footway = [
 [-2971.6, -188.3, 0.75, 0.66, 201.42, 202.11],
 [-2969, -183.4, 0.04, 1, 200.1, 200.66],
 [-2968.8, -179.4, 0.04, 1, 198.99, 199.57],
 [-2960.2, -174.4, 1, -0.06, 199.01, 198.42],
 [-2946.2, -166.5, 0.97, 0.26, 196.44, 196.22],
 [-2938.5, -164.6, 0.97, 0.22, 195.28, 195.4]
];

test('The footway below the yard of Chemin des Prises follows the survey, level across', () => {
 for (const [x, z, dx, dz, height, ground] of footway)
  for (const s of [-1, 0, 1]) {
   const h = graded(x - s * dz, z + s * dx, ground);
   assert.ok(Math.abs(h - height) < 0.3, `${x}, ${z}, ${s} m across: ${h}, not ${height}`);
  }
});

test('Rue Jämes-Paris bends inside one way at its crossing', () => {
 // Two ways meeting at the bend leave its outer corner without asphalt.
 const {points} = way(1485281220),
  bend = '-2916.36,429.77';
 const at = points.map(String).indexOf(bend);
 assert.ok(at > 0 && at < points.length - 1);
 const streets = roads.filter(r => r.name === 'Rue Jämes-Paris' && r.points.map(String).includes(bend));
 assert.equal(streets.length, 1);
 assert.ok(way(35473642).points.map(String).includes(String(points[0])));
 assert.ok(
  way(1485281222)
   .points.map(String)
   .includes(String(points.at(-1)))
 );
});

test('Chemin de Pierre Gelée keeps a crown and an extra row where the track drops away', () => {
 const {points, width} = way(1246272042),
  at = points.map(String).indexOf(String(way(51820065).points[0]));
 assert.ok(at > 0);
 // Only a road over 4.2 m wide has points along its centre (network.ts).
 assert.ok(width > 4.2);
 assert.ok(Math.hypot(points[at + 1][0] - points[at][0], points[at + 1][1] - points[at][1]) < 4);
});
