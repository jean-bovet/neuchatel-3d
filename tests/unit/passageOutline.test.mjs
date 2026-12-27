import assert from 'node:assert/strict';
import test from 'node:test';
import {passageKeep} from '../../src/roads/passageOutline.ts';

// A bent way 2 m wide: 10 m east, then 10 m south. Its west mouth is oblique
// to the way, its south mouth square. Sides 5 and 2 are the mouths.
const bend = [
 [0, 0],
 [12, 0],
 [12, 12],
 [10, 12],
 [10, 2],
 [2, 2]
];
const mouths = [2, 5];
const inside = ({x, z}) => (z > 0 && z < 2 && x > z && x < 12) || (x > 10 && x < 12 && z > 0 && z < 12);
const make = (outline = bend, open = mouths) => passageKeep(outline, open, () => 3);
const point = (x, z, y = 1.8) => ({x, y, z});
const place = (keep, x, z) => keep(point(x, z), true);
const reversed = [...bend].reverse(),
 // Side i of the reversed run joins the corners 5 - i and 4 - i.
 back = mouths.map(i => (4 - i + 6) % 6);

test('a step of any length ends inside, from the first one after a scripted pose', () => {
 for (const [outline, open] of [
  [bend, mouths],
  [reversed, back]
 ])
  for (const [x, z] of [
   [5, 1],
   [9.5, 1],
   [11.4, 0.6],
   [11, 6]
  ])
   for (let a = 0; a < 360; a += 7)
    for (const far of [0.05, 0.7, 5, 18, 400]) {
     const keep = make(outline, open);
     assert.equal(place(keep, x, z), false);
     const p = point(x + far * Math.cos(a), z + far * Math.sin(a)),
      asked = {...p};
     const moved = keep(p);
     assert.equal(moved, p.x !== asked.x || p.z !== asked.z);
     // Out only over the line of a mouth: west of the oblique one, south of the square one.
     if (!inside(p)) assert.ok(p.x < p.z + 1e-9 || p.z > 12 - 1e-9, [x, z, a, far, p.x, p.z].join());
     else
      for (const [wx, wz] of [
       [p.x, 0],
       [12, p.z]
      ])
       assert.ok(Math.hypot(p.x - wx, p.z - wz) > 0.39, [x, z, a, far, p.x, p.z].join());
    }
});

test('the outer corner of the bend holds, and the camera slides on around it', () => {
 const keep = make();
 place(keep, 9, 1);
 let p = point(9, 1);
 for (let i = 0; i < 60; i++) {
  p = point(p.x + 0.3, p.z + 0.2);
  keep(p);
  assert.ok(p.z > 12 || (p.x <= 11.6 + 1e-6 && inside(p)), [p.x, p.z].join());
 }
 assert.ok(p.z > 12, 'out by the south mouth');
});

test('a long step that slides out by a mouth ends just outside it', () => {
 const keep = make();
 place(keep, 11, 6);
 const p = point(20, 20);
 assert.equal(keep(p), true);
 assert.ok(p.z > 12 && p.z < 12.31 && p.x < 11.7, [p.x, p.z].join());
});

test('a mouth lets the camera out, and the open street beside it is free', () => {
 const keep = make();
 place(keep, 3, 1);
 const out = point(-4, 1);
 assert.equal(keep(out), false);
 assert.deepEqual(out, point(-4, 1));
 // In front of the oblique façade, on both sides of the mouth and along it.
 for (const [x, z] of [
  [-0.5, 0.2],
  [0.8, 1.2],
  [1.5, 2.5],
  [3, 5],
  [-3, -4]
 ]) {
  const p = point(x, z);
  assert.equal(keep(p), false, [x, z].join());
  assert.deepEqual(p, point(x, z));
 }
});

test('above the way, under a script or set down elsewhere, the camera is left alone', () => {
 const keep = make();
 place(keep, 5, 1);
 const above = point(5, 6, 3);
 assert.equal(keep(above), false);
 assert.deepEqual(above, point(5, 6, 3));
 place(keep, 5, 1);
 assert.equal(place(keep, 5, 7), false);
 place(keep, 5, 1);
 const set = point(5, 9);
 assert.equal(keep(set, false, true), false);
 assert.deepEqual(set, point(5, 9));
 // Never inside: not held.
 const house = point(5, 6);
 assert.equal(keep(house), false);
});
