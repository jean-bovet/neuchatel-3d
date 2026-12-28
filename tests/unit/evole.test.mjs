import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';
import {evolePath, evolePathLevel, evoleRoof, evoleSteps, evoleTerrace} from '../../src/roads/evoleSteps.ts';

test('The Evole steps join their landings and leave the pavement alone', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 const {points, flights} = roads.find(r => r.id === evoleSteps.way);
 const [[ax, az], [bx, bz]] = points,
  length = Math.hypot(bx - ax, bz - az);
 // Each part starts where the last one ends, at its height, up to the pavement.
 let end = flights[0][1],
  top = flights[0][4];
 for (const [, start, run, count, foot, rise] of flights) {
  assert.ok(Math.abs(start - end) < 0.02, `gap at ${start}`);
  assert.ok(Math.abs(foot - top) < 0.02, `step at ${start}`);
  assert.ok(rise < 0.18 && (count === 1 || run > 0.3));
  end = start + run * count;
  top = foot + rise * count;
 }
 assert.ok(end > length && Math.abs(top - 24.05) < 0.02);
 // The insert digs only beside the wall, 10 m and more from the margin of the centre.
 assert.ok(evoleSteps.minX + evoleSteps.width <= -1010);
 const at = (t, s) => [ax + ((bx - ax) * t - (bz - az) * s) / length, az + ((bz - az) * t + (bx - ax) * s) / length];
 for (let t = -8; t <= 20; t++) {
  assert.equal(evoleSteps.shape(...at(t, -0.75), 24.2), 24.2);
  assert.ok(evoleSteps.shape(...at(t, 3), 15) <= 15);
 }
 // The ground stays under every landing and tread.
 for (const [, start, run, count, foot, rise] of flights)
  for (let j = 0; j < count; j++)
   for (const s of [-0.4, 0.5, 1.4])
    assert.ok(evoleSteps.shape(...at(start + run * (j + 0.5), s), 24) < foot + rise * (j + 1) - 0.05);
});

test('Rue de l’Evole keeps both pavements level with the street outside the centre margin', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 indexGrades(roads);
 // Each row holds a point and its swissALTI3D height above 429 m LN02 (2021,
 // 0.5 m grid). A flat 20 m ground 4 m lower stands in for the bank below.
 for (const [x, z, height] of [
  [-1143, 452.9, 26.33], // Lake pavement at the wall edge.
  [-1101.1, 425.6, 25.25],
  [-1056.5, 403.1, 24.11], // Bus stop, where the bank had been sampled.
  [-1047.2, 399.4, 24.1],
  [-1028.6, 392.2, 23.76],
  [-1208.9, 493.7, 26.39], // Uphill pavement.
  [-1193.8, 482.2, 26.58],
  [-1192.3, 468.3, 28.79], // Steps above the crossing.
  [-1202.9, 451.4, 34]
 ])
  assert.ok(Math.abs(graded(x, z, height - 4) - height) < 0.2, `${x}, ${z}: ${graded(x, z, height - 4)}`);
 // The runs change nothing in the 10 m beside the centre grid.
 const walk = roads.find(r => r.id === 1541266534);
 assert.deepEqual(
  walk.grade[0]
   .slice(1)
   .reduce((h, d) => [...h, h.at(-1) + d], [0])
   .slice(-4),
  [234, 230, 228, 225]
 );
});

test('The Evole footbridge joins the steps and the roof, and clears the gap behind the house', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 const [, , , , foot] = roads.find(r => r.id === evoleSteps.way).flights[0];
 assert.ok(Math.abs(evolePathLevel(0) - foot) < 0.01);
 // Surveyed levels (swissSURFACE3D 2025) at a distance down the stair.
 for (const [d, level] of [
  [3, 14.93],
  [4.2, 14.3],
  [5.4, 13.63],
  [6.55, 13.04],
  [7.5, 12.5],
  [8.4, 12.03]
 ])
  assert.ok(Math.abs(evolePathLevel(d) - level) < 0.1, `${d}: ${evolePathLevel(d)}`);
 const [x0, z0, east, south] = evoleRoof;
 let walked = 0,
  gap = 0;
 for (let i = 1; i < evolePath.length; i++) {
  const [a, b] = evolePath[i - 1],
   [c, e] = evolePath[i],
   l = Math.hypot(c - a, e - b);
  for (let t = 0; t < l; t += 0.1) {
   const x = a + ((c - a) * t) / l,
    z = b + ((e - b) * t) / l,
    clear = evolePathLevel(walked + t) - evoleSteps.shape(x, z, 24);
   assert.ok(clear > 0.09, `buried at ${x}, ${z}: ${clear}`);
   if ((x - x0) * east + (z - z0) * south > -28.6 && z < 414.5) gap = Math.max(gap, clear);
  }
  walked += l;
 }
 assert.ok(evolePathLevel(walked) - evoleTerrace < 0.02);
 assert.ok(gap > 3, `gap ${gap}`);
 // The ground no longer covers the corner of the roof, 11.62 m above the origin.
 for (const [x, z] of [
  [-1057, 416],
  [-1055, 418],
  [-1053, 424]
 ])
  assert.ok(evoleSteps.shape(x, z, 14) < 11.3);
});
