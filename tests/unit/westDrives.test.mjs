import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
// Four drives and a garden stair at the western edge of Peseux.
const added = [36288470, 41993855, 193383054, 1589182574, 43727509];

test('Each western drive is there once and leaves its street at a shared point', () => {
 for (const id of added) assert.equal(roads.filter(r => r.id === id).length, 1, String(id));
 for (const [id, street] of [
  [36288470, 51870994],
  [1589182574, 51870994],
  [41993855, 35474156],
  [193383054, 374364468],
  [43727509, 1589182574]
 ])
  assert.ok(
   way(street)
    .points.map(String)
    .includes(String(way(id).points[0])),
   `${id} at ${street}`
  );
});

test('The drives and their level strips stay inside the edge of the ground', () => {
 for (const id of added) {
  const {points, grade, shelf, kind} = way(id);
  assert.ok(
   points.every(([x]) => x > -2990),
   String(id)
  );
  grade.forEach(([start, ...steps], run) => {
   const level = (Array.isArray(shelf) ? shelf[run] : shelf) ?? (kind === 'steps' ? 3.4 : 5.6);
   const end = start + 10 * (steps.length - 1);
   let d = 0;
   for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
     [u, v] = points[i],
     length = Math.hypot(u - x, v - z);
    for (let s = 0; s <= length; s += 0.5)
     if (d + s >= start && d + s <= end)
      assert.ok(x + ((u - x) * s) / length - level - 3.5 >= -2990, `${id} at ${d + s}`);
    d += length;
   }
  });
 }
});

test('The lane and the stair above it meet at one height', () => {
 const {grade: lane} = way(1589182574),
  {grade: stair} = way(43727509);
 assert.equal(
  lane[0].slice(1).reduce((a, b) => a + b),
  stair[0][1]
 );
});

test('The ground follows the survey under the western drives', () => {
 indexGrades(roads);
 // Point, swissALTI3D height (2021) in metres above 429 m LN02, and the 20 m ground there.
 for (const [x, z, height, before] of [
  [-2976.05, -31.52, 161.2, 160.9],
  [-2980.18, -62.57, 165.5, 166.4],
  [-2941.7, -37.79, 164.0, 164.4],
  [-2963.17, 179.24, 115.3, 115.2],
  [-2976.9, 172.72, 116.1, 116.9],
  [-2983.27, 177.56, 116.1, 117.3],
  [-2979.7, 389.49, 110.7, 110.9],
  [-2944.84, -80.76, 172.2, 172.5]
 ])
  assert.ok(Math.abs(graded(x, z, before) - height) < 0.35, `${x}, ${z}: ${graded(x, z, before)}`);
});
