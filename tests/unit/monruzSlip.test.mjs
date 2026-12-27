import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {monruzSlip, slipApproach, slipBank, slipFloor, slipOpening} from '../../src/roads/monruzSlip.ts';
import {monruz, monruzFloor} from '../../src/roads/monruz.ts';

const city = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => city.roads.find(r => r.id === id);
const ground = {height: x => (x < 2475 ? -0.7 : 5.3)};
const outside = [];
const mesh = monruzSlip(city, ground, (...corners) => outside.push(...corners.slice(0, 4)));
monruz(city, ground, () => {});

test('Monruz slip road has an unobstructed passage and a separate surface above', () => {
 const [[x, z], [u, v]] = way(1394048675).points;
 for (let k = 0; k <= 40; k++) {
  const t = k / 40,
   a = x + t * (u - x),
   b = z + t * (v - z);
  const h = slipFloor(a, 0.6, b);
  assert.ok(Math.abs(h - (-1.3 - 0.6 * t)) < 0.01);
  assert.equal(monruzFloor(a, 0.6, b), undefined);
  for (const y of [5.2, 7]) assert.equal(slipFloor(a, y, b), undefined);
  if (!k || k === 40) continue;
  for (const dy of [-1, 1]) {
   const ray = new Raycaster(new Vector3(a, h + 2, b), new Vector3(0, dy, 0));
   const hit = ray.intersectObject(mesh)[0];
   assert.ok(Math.abs(hit.point.y - h - (dy > 0 ? 4.85 : 0)) < 0.01);
  }
 }
 const sight = new Raycaster(new Vector3(x, 0.6, z), new Vector3(u - x, -0.6, v - z).normalize());
 assert.equal(sight.intersectObject(mesh).length, 0);
 const grid = new Float32Array([2490, -2.38, -1470, 2510, 1.31, -1490, 2470, -1.97, -1450]);
 slipBank(grid);
 assert.ok(grid[1] > 5 && grid[4] > 5 && grid[7] < -1.96);
});

test('Both surface seams meet the custom asphalt and the shared motorway ends stay unchanged', () => {
 for (const [id, index] of [
  [37300252, 1],
  [61996778, 0]
 ]) {
  const r = way(id);
  const points = slipApproach(r).points;
  assert.deepEqual(points[1 - index], r.points[index ? 0 : 1]);
  const [x, z] = points[index];
  const h = ground.height(x) + 0.115;
  assert.ok(outside.some(([a, y, b]) => a === x && b === z && Math.abs(y - h) < 1e-6));
  assert.ok(Math.abs(slipFloor(x, h + 1.8, z) - h) < 1e-6);
 }
 const cuts = slipOpening()
  .split('discard;')
  .slice(0, -1)
  .map(cut =>
   Array.from(cut.matchAll(/vec2\(([^)]+)\),vec2\(([^)]+)\)/g), ([, a, b]) => (a + ',' + b).split(',').map(Number))
  );
 const open = (x, z) => cuts.some(edges => edges.every(([u, v, a, b]) => (x - u) * a + (z - v) * b >= 0));
 assert.equal(open(2505, -1482), false);
 for (const [x, z] of [
  [2480, -1461.84],
  [2492, -1471.6],
  [2518, -1493],
  [2530, -1503.44],
  [2538, -1510.71]
 ]) {
  assert.ok(open(x, z));
  assert.ok(Number.isFinite(slipFloor(x, x > 2520 ? 4 : 0, z)));
 }
 for (const id of [37300251, 137361924, 1311531852]) {
  assert.equal(slipApproach(way(id)), way(id));
  const points = way(id).points;
  for (let i = 1; i < points.length; i++) {
   const [a, b] = points[i - 1],
    [c, d] = points[i];
   for (let k = 0; k <= 100; k++) {
    const x = a + ((c - a) * k) / 100,
     z = b + ((d - b) * k) / 100;
    assert.equal(open(x, z), false);
    assert.equal(slipFloor(x, 0, z), undefined);
   }
  }
 }
});
