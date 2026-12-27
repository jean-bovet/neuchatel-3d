import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {deckLevel, vauseyon, vauseyonFloor, vauseyonApproach, viaductBank} from '../../src/roads/vauseyon.ts';
import {tunnelFloor} from '../../src/roads/rail.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const road = id => roads.find(r => r.id === id);
const outer = [];
const mesh = vauseyon({height: deckLevel}, (a, b, c, d) => outer.push([a, b, c, d]));
test('The exposed roadway and all six portal frames receive city lighting', () => {
 const fronts = new Set(outer.filter(points => points.every(p => p[0] === points[0][0])).map(points => points[0][0]));
 assert.equal(fronts.size, 6);
 assert.ok(outer.some(([a, b, c]) => a[0] === -1213.43 && c[0] === -1189.69 && a[1] === b[1]));
});
test('The Vauseyon 2 m inset clears both viaduct decks right up to the lip', () => {
 const grid = JSON.parse(readFileSync('public/data/vauseyon.json'));
 for (const id of [24515324, 35431629]) {
  const [x, z] = road(id).points.at(id === 24515324 ? 0 : -1);
  const deck = deckLevel(x);
  for (const a of [-1444, -1442]) {
   for (let b = Math.floor((z - 3.61) / 2) * 2; b <= z + 5.61; b += 2) {
    const h = grid.heights[(a - grid.minX) / 2 + ((b - grid.minZ) / 2) * grid.columns] - 429;
    assert.ok(viaductBank(a, b, h) < deck);
   }
  }
  assert.ok(Math.abs(vauseyonFloor(x, deck + 2, z) - deck) < 0.001);
 }
});
const hit = (p, d) =>
 new Raycaster(new Vector3(...p), new Vector3(...d).normalize()).intersectObject(mesh)[0]?.distance;
test('All six mapped alignments have matching camera, pavement and soffit levels', () => {
 for (const id of [24453539, 82550039, 264162243, 147233734, 39751619, 43094163]) {
  const points = road(id).points;
  for (let i = 1; i < points.length; i++) {
   const [a, b] = points[i - 1],
    [c, d] = points[i];
   for (let j = 0.5; j < 60; j++) {
    const x = a + ((c - a) * j) / 60,
     z = b + ((d - b) * j) / 60;
    const h = vauseyonFloor(x, deckLevel(x) + 2, z);
    assert.ok(Number.isFinite(h), [id, x, z].join());
    const eye = [x, h + 2, z];
    assert.ok(Math.abs(hit(eye, [0, -1, 0]) - 2) < 0.002, eye.join());
    assert.ok(Math.abs(hit(eye, [0, 1, 0]) - 2.8) < 0.05, eye.join());
    assert.ok(vauseyonFloor(x, undefined, z) > h + 5.3);
    assert.equal(vauseyonFloor(x, h + 5.5, z), undefined);
    assert.equal(tunnelFloor(...eye), undefined);
   }
  }
 }
});
test('The chambers are open through both forks, but the long bend hides daylight', () => {
 for (const [a, b] of [
  [
   [-1432, 192],
   [-1385, 192]
  ],
  [
   [-1394, 209],
   [-1320, 189]
  ]
 ]) {
  const x = b[0] - a[0],
   z = b[1] - a[1];
  const distance = hit([a[0], deckLevel(a[0]) + 2, a[1]], [x, -0.071 * x, z]);
  assert.ok(distance > Math.hypot(x, z), String(distance));
 }
 assert.ok(hit([-1442, 72, 208], [431, -30, -151]) < 100);
});
test('Keep the railway floor and service spur separate and trim only the approach ribbons', () => {
 assert.equal(vauseyonFloor(-976.395, 47, 69.015), undefined);
 assert.equal(tunnelFloor(-976.395, 47, 69.015), 45.65);
 assert.equal(vauseyonFloor(-1273.38, 60, 184.61), undefined);
 assert.equal(vauseyonApproach(road(865754552)), road(865754552));
 for (const [id, end, x] of [
  [39751618, -1, -1419.05],
  [43094161, 0, -1456.28],
  [684786148, -1, -994.83],
  [1343526345, 0, -991.17]
 ]) {
  const [a, z] = vauseyonApproach(road(id)).points.at(end);
  assert.equal(a, x);
  assert.ok(Number.isFinite(vauseyonFloor(a, deckLevel(a) + 3, z)));
 }
});
