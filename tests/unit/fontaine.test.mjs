import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';
import {zebras} from '../../src/roads/crossingData.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);

test('Place de la Fontaine links Rue du Lac to Rue de la Chapelle inside the model', () => {
 const {points, name} = way(374364468);
 assert.equal(name, 'Place de la Fontaine');
 assert.deepEqual(points[0], way(39953420).points.at(-1));
 const chapelle = way(39438444).points.map(String);
 assert.ok(chapelle.includes(String(points[2])));
 assert.ok(chapelle.includes(String(points.at(-1))));
 // Level strip and bank reach 9 m. The edge of the model is at x = -2990.
 assert.ok(points.every(([x]) => x > -2981));
 for (const node of [points[4], way(39438444).points[1]])
  assert.ok(
   zebras.some(([x, z]) => x === node[0] && z === node[1]),
   String(node)
  );
});

test('Rue du Lac and Rue Jämes-Paris follow the survey through their junction', () => {
 indexGrades(roads);
 // Point, swissALTI3D height above 429 m LN02 (2021) and the 20 m ground
 // there before, which must not show through.
 for (const [x, z, height, before] of [
  [-2876.9, 472.5, 103.37, 102.5], // The former dip in Rue du Lac.
  [-2888.3, 450.2, 105.83, 105.9],
  [-2901.31, 428.06, 107.69, 107.8], // Drive opposite the corner.
  [-2910.22, 420.29, 108.29, 108.6], // Junction.
  [-2926.8, 433.5, 107.78, 107.7], // Rue Jämes-Paris.
  [-2953.6, 440.7, 107.66, 107.4],
  [-2929.7, 453.8, 105.46, 106], // Drive down to the yard.
  [-2907, 456.5, 105, 105.2], // Yard.
  [-2930.6, 464.6, 104.98, 105.3],
  [-2932.1, 399.8, 110.68, 110.7], // Rue du Lac, uphill.
  [-2947.5, 386.9, 111.88, 112.3],
  [-2960.34, 370.73, 112.65, 112.8] // The square.
 ])
  assert.ok(Math.abs(graded(x, z, before) - height) < 0.2, `${x}, ${z}: ${graded(x, z, before)}`);
 // Across Rue Jämes-Paris, 2.6 m to each side of the centre.
 const tilt = graded(-2925.9, 435.95, 107.3) - graded(-2927.7, 431.05, 108.1);
 assert.ok(Math.abs(tilt) < 0.15, `Tilt: ${tilt}`);
});
