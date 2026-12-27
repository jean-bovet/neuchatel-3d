import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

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
