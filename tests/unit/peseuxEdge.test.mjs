import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
// Ways that the map extract left out west of longitude 6.89°.
const added = [
 35474168, 35536183, 35536184, 35536185, 35536186, 36288470, 39438443, 41993855, 42098317, 43727509, 193383054,
 321473132, 353469965, 803029215, 1125456534, 1133002235, 1485126886, 1485126887, 1485126888, 1485126890, 1485126891,
 1485126892, 1485126896, 1589182574, 1593597796
];

test('The western edge of Peseux has every added way once, joined to the streets', () => {
 assert.equal(new Set(roads.map(r => r.id)).size, roads.length);
 for (const id of added) assert.ok(way(id), String(id));
 for (const [id, end, street] of [
  [39438443, 0, 374364468],
  [321473132, -1, 1485281218],
  [193383054, 0, 374364468],
  [1485126892, -1, 35473642],
  [1485126892, 0, 35536179],
  [42098317, 0, 374364465],
  [41993855, 0, 35474156],
  [36288470, 0, 51870994],
  [1589182574, 0, 51870994],
  [43727509, 0, 1589182574],
  [803029215, 0, 114189353],
  [1125456534, -1, 35536184],
  [353469965, -1, 61294453]
 ])
  assert.ok(
   way(street)
    .points.map(String)
    .includes(String(way(id).points.at(end))),
   `${id} at ${street}`
  );
});

test('Grades near the western edge stay inside the model', () => {
 // A level strip and its bank that cross x = -2990 would be dropped.
 for (const id of added) {
  const {points, grade = [], shelf, kind} = way(id);
  grade.forEach(([start, ...steps], run) => {
   const level = (Array.isArray(shelf) ? shelf[run] : shelf) ?? (kind === 'steps' ? 3.4 : 5.6);
   let d = 0;
   points.forEach(([x, z], i) => {
    if (i) d += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
    if (d >= start && d <= start + 10 * (steps.length - 1)) assert.ok(x - level - 3.5 >= -2990, `${id} at ${d}`);
   });
  });
 }
});

test('The added lanes follow the survey', () => {
 indexGrades(roads);
 // Point, swissALTI3D height above 429 m LN02 (2021) and the 20 m ground
 // there before, which must not show through.
 for (const [x, z, height, before] of [
  [-2950.9, 56.2, 146.47, 148.4],
  [-2974.9, 171.2, 116.12, 116.8],
  [-2979.7, -59.3, 165.01, 165.9],
  [-2944.4, -51.5, 166.21, 166.4],
  [-2969.2, -194.2, 202.99, 203.2],
  [-2956.3, 477.7, 106.34, 105.2],
  [-2981.8, 562.0, 106.77, 105.9]
 ])
  assert.ok(Math.abs(graded(x, z, before) - height) < 0.25, `${x}, ${z}: ${graded(x, z, before)}`);
});
