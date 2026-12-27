import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster, Vector3} from 'three';
import {
 gradeJeanrenaud,
 jeanrenaud,
 jeanrenaudApproach,
 jeanrenaudCover,
 jeanrenaudCut,
 jeanrenaudFloor,
 jeanrenaudPath
} from '../../src/roads/jeanrenaud.ts';
import {serrieresFloor, serrieresTunnel} from '../../src/roads/serrieresTunnel.ts';

const g = JSON.parse(readFileSync('public/data/geography.json'));
const road = id => g.roads.find(r => r.id === id);
const ground = {height: () => 13};
const quay = jeanrenaud(ground, () => {});
const a5 = serrieresTunnel(g, ground, () => {});
const up = new Vector3(0, 1, 0);
const down = new Vector3(0, -1, 0);

test('Quai Jeanrenaud follows both bends and keeps the floor inside the lining', () => {
 const points = road(317253539).points;
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   [a, b] = points[i];
  for (let j = 0; j < 30; j++) {
   const u = x + ((a - x) * j) / 30;
   if (u >= -1850) continue;
   for (const offset of [-2.8, 2.8]) {
    const v = new Vector3(u, 8, z + ((b - z) * j) / 30 + offset);
    const h = jeanrenaudFloor(u, v.y, v.z);
    assert.ok(Math.abs(new Raycaster(v, down).intersectObject(quay)[0].point.y - h) < 0.001);
    assert.ok(Math.abs(new Raycaster(v, up).intersectObject(quay)[0].point.y - h - 4.65) < 0.001);
    assert.equal(jeanrenaudFloor(u, h + 4.66, v.z), undefined);
   }
  }
 }
 // The chord hits the south wall. From the last bend the exit is visible.
 const chord = new Raycaster(new Vector3(-1951, 9, 1002), new Vector3(101, -3, 1.34).normalize());
 assert.ok(chord.intersectObject(quay)[0].distance < 40);
 // A narrow sight line remains near the uphill edge of both mouths.
 const grazing = new Raycaster(new Vector3(-1952, 9.65, 998.5), new Vector3(102, -3.15, 1.2).normalize());
 assert.equal(grazing.intersectObject(quay).length, 0);
 const exit = new Raycaster(new Vector3(-1899.76, 8, 995.9), new Vector3(49.76, -1.5, 7.44).normalize());
 assert.equal(exit.intersectObject(quay).length, 0);
});

test('Separate camera bands above the A5 and below the crossing path', () => {
 const x = -1933.457,
  z = 998.27;
 const lower = serrieresFloor(x, 2, z),
  upper = jeanrenaudFloor(x, 9, z);
 assert.ok(Math.abs(lower - 0.05) < 0.01 && Math.abs(upper - 7.08) < 0.01);
 assert.equal(serrieresFloor(x, 9, z), undefined);
 assert.equal(jeanrenaudFloor(x, 2, z), undefined);
 assert.equal(jeanrenaudFloor(-1935.98, 12.27, 997.55), undefined);
 for (const [x, z] of [
  [-1862.79, 1014.05],
  [-1865.59, 1024.18]
 ]) {
  assert.equal(jeanrenaudFloor(x, 9, z), undefined);
  assert.ok(serrieresFloor(x, 2, z) < 1.65);
 }
 // Compare the actual vaulted ceiling, including its extra rise away
 // from the A5 entrance, with the upper slab across their overlap.
 let samples = 0;
 for (let x = -1952; x < -1850; x++)
  for (let z = 991; z < 1010; z++) {
   const deck = serrieresFloor(x, 2, z);
   if (deck === undefined || jeanrenaudFloor(x, 8, z) === undefined) continue;
   const roof = new Raycaster(new Vector3(x, deck + 2, z), up).intersectObject(a5)[0];
   const floor = new Raycaster(new Vector3(x, 8, z), down).intersectObject(quay)[0];
   assert.ok(floor.point.y - roof.point.y > 0.65);
   samples++;
  }
 assert.ok(samples > 100);
});

test('Only the approach strips are replaced and the A5 grid remains intact', () => {
 assert.ok(jeanrenaudCut(-1954, 998));
 assert.ok(jeanrenaudCut(-1850, 1000));
 assert.ok(jeanrenaudCut(-1850, 990, 7, 7));
 assert.ok(!jeanrenaudCut(-1850, 1010));
 const p = new Float32Array([-1850, 6, 1001, -1850, 3, 1010, -1936, 14, 998]);
 gradeJeanrenaud(p);
 assert.ok(p[1] > 9.7 && p[4] === 3 && p[7] === 14);
 assert.ok(jeanrenaudPath(553052867, -1848, 5) > 9.6);
 assert.ok(jeanrenaudPath(1125456843, -1954, 8) > 12.8);
 assert.equal(jeanrenaudPath(1125456843, -1862.79, 8.97), 8.97);
 assert.ok(jeanrenaudCover(-1951, 999, 10.1) > 12.6);
 assert.equal(jeanrenaudCover(-1862.79, 1014.05, 8.97), 8.97);
 assert.equal(jeanrenaudApproach(road(1125456843)), road(1125456843));
 assert.equal(jeanrenaudApproach(road(317253531)).points[0][0], -1959);
 assert.equal(jeanrenaudApproach(road(1312955107)).points.at(-1)[0], -1840);
});
