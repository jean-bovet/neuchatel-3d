import {BufferAttribute, BufferGeometry} from 'three';
import type {Kit, P, Place, XY} from './shared/kit';
import {along, corner, lift, plane, turf} from '../roads/charmettesPass';

// The football pitch of the Terrains des Charmettes: one fenced field of
// artificial turf. Everything is read off SWISSIMAGE (10 cm): the turf, a
// 57 m pitch in white, the dashed outline of a longer one, a small pitch
// across the east end in yellow with a red court inside it, four goals,
// four floodlight masts and the fence. The survey gives the turf as a plane
// that falls 1 m from west to east; the heights of everything standing on
// it are estimates, because no photograph of the place was available.
// Positions are metres along the pitch from its north-west corner (u, towards
// the east-south-east) and across it (v, towards the south-south-west).
// The frame, the turf and its plane are in ../roads/charmettesPass.ts, which
// also tells walkers where to stand. See docs/places/charmettes.md.
export const spot = (u: number, v: number): XY => [
 corner[0] + along[0] * u - along[1] * v,
 corner[1] + along[1] * u + along[0] * v
];
// The strip of turf on the bank north of the fence.
export const strip = [29.8, -5.5, 44.7, -2.4];
// Painted rectangles: the white pitch, its two penalty areas, the dashed
// outline, the yellow pitch and the red court.
export const pitch = [0.9, 3, 58, 44],
 areas = [
  [0.9, 9, 12.9, 38],
  [46, 9, 58, 38]
 ],
 outline = [0, 0, 90.3, 44.2],
 small = [62.3, 3, 87.4, 44],
 court = [65, 16.1, 84.4, 30.8];
// Goals 5 m wide and 2 m high: where the line is, and which way is behind.
export const goals = [
 [0.9, 23.5, -1, 0],
 [58, 23.5, 1, 0],
 [74.85, 3, 0, -1],
 [74.85, 44, 0, 1]
];
// Floodlight masts just outside the fence; 15 m from the length of a shadow.
export const masts = [
 [16.6, -3.4],
 [72.7, -3.4],
 [17.2, 47.7],
 [73.1, 47.7]
];
// Estimated: 4 m behind the goals, from the shadows, and 2 m along the sides.
export const fence = [4, 2];
const paint = lift + 0.04;

const green = [0x34603e, 0x305a3a],
 kerb = 0x8b8f87,
 white = 0xf3f3ec,
 yellow = 0xe3cb45,
 red = 0xb65a45,
 metal = 0x9aa3a4,
 wire = 0x55635c;

function draw(k: Kit) {
 // 33 by 18 points about 3 m apart. The turf is held on the surveyed plane,
 // or on the model's ground where that is higher. The model's ground is a
 // 20 m grid: it follows the plane within 0.1 m in the middle and sags
 // under the east edges, where the real pitch is a terrace. The first row
 // is the strip on the bank, which lies on the ground. Turf and paint
 // share these facets, so no line sinks into the turf.
 const us = Array.from({length: 33}, (_, i) => turf[0] + (i * (turf[2] - turf[0])) / 32),
  vs = [strip[1], ...Array.from({length: 17}, (_, j) => turf[1] + (j * (turf[3] - turf[1])) / 16)];
 const heights = us.map(u => vs.map((v, j) => Math.max(j ? plane(u) : 0, k.height(...spot(u, v)))));
 const cell = (list: number[], value: number) => {
  const next = list.findIndex(edge => edge > value);
  return Math.max(0, (next < 0 ? list.length - 1 : next) - 1);
 };
 const level = (u: number, v: number) => {
  const i = cell(us, u),
   j = cell(vs, v),
   a = (u - us[i]) / (us[i + 1] - us[i]),
   b = (v - vs[j]) / (vs[j + 1] - vs[j]);
  const h = (m: number, n: number) => heights[i + m][j + n];
  return a + b <= 1
   ? h(0, 0) + (h(1, 0) - h(0, 0)) * a + (h(0, 1) - h(0, 0)) * b
   : h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - a) + (h(1, 0) - h(1, 1)) * (1 - b);
 };
 const point = (u: number, v: number, up = 0): P => {
  const [x, z] = spot(u, v);
  return [x, level(u, v) + up, z];
 };
 // A flat piece, cut wherever it crosses a line of ground points.
 const cuts = (list: number[], from: number, to: number) => [
  from,
  ...list.filter(edge => edge > from + 0.01 && edge < to - 0.01),
  to
 ];
 function patch(kit: Kit, [u0, v0, u1, v1]: number[], colour: number, up = paint) {
  const a = cuts(us, u0, u1),
   b = cuts(vs, v0, v1),
   points: number[] = [],
   index: number[] = [];
  for (const u of a) for (const v of b) points.push(...point(u, v, up));
  for (let i = 0; i < a.length - 1; i++)
   for (let j = 0; j < b.length - 1; j++) {
    const n = i * b.length + j;
    index.push(n, n + 1, n + b.length, n + b.length, n + 1, n + b.length + 1);
   }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  kit.add(shape, [0, 0, 0], colour);
 }
 // The lines of a rectangle, 15 cm wide. `open` leaves out one side:
 // 0 west, 1 east.
 function lines(kit: Kit, [u0, v0, u1, v1]: number[], colour: number, open = -1) {
  const w = 0.075;
  for (const v of [v0, v1]) patch(kit, [u0 - w, v - w, u1 + w, v + w], colour);
  [u0, u1].forEach((u, side) => side !== open && patch(kit, [u - w, v0, u + w, v1], colour));
 }

 // Turf in mown bands across the pitch, as the image shows them.
 us.slice(0, -1).forEach((u, i) => patch(k, [u, turf[1], us[i + 1], turf[3]], green[i % 2], lift));
 patch(k, strip, green[1], lift);
 // The edge of the terrace, down into the model's ground.
 const [u0, v0, u1, v1] = turf,
  rows = vs.slice(1),
  round = [
   ...us.map(u => [u, v0]),
   ...rows.map(v => [u1, v]),
   ...us.map(u => [u, v1]).reverse(),
   ...rows.map(v => [u0, v]).reverse()
  ],
  wall: number[] = [],
  faces: number[] = [];
 round.forEach(([u, v], i) => {
  const [x, y, z] = point(u, v, lift);
  wall.push(x, y, z, x, k.height(x, z) - 0.4, z);
  if (i) faces.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
 });
 const edge = new BufferGeometry();
 edge.setAttribute('position', new BufferAttribute(new Float32Array(wall), 3));
 edge.setIndex(faces);
 edge.computeVertexNormals();
 k.add(edge, [0, 0, 0], kerb);
 lines(k, pitch, white);
 patch(k, [29.375, pitch[1], 29.525, pitch[3]], white);
 areas.forEach((area, side) => lines(k, area, white, side));
 k.fine(near => {
  for (const u of [8.4, 50.5]) patch(near, [u - 0.11, 23.39, u + 0.11, 23.61], white);
  // 1.8 m dashes every 3.8 m along the north and east sides.
  for (let d = 0; d + 1.8 < outline[2]; d += 3.8) patch(near, [d, -0.06, d + 1.8, 0.06], white);
  for (let d = 0.4; d + 1.8 < outline[3]; d += 3.8) patch(near, [90.24, d, 90.36, d + 1.8], white);
  lines(near, small, yellow);
  for (const v of [13, 34]) patch(near, [small[0], v - 0.05, small[2], v + 0.05], yellow);
  lines(near, court, red);
 });

 for (const [u, v, du, dv] of goals) {
  // Local x runs along the goal line and +z points behind the goal.
  const back = [along[0] * du - along[1] * dv, along[1] * du + along[0] * dv];
  k.at(point(u, v, lift), Math.atan2(back[0], back[1]), () => {
   for (const x of [-2.5, 2.5]) k.post([x, 1, 0], 0.05, 0.05, 2, white, 8);
   k.bar([-2.55, 2, 0], [2.55, 2, 0], 0.05, white);
   k.fine(near => {
    for (const x of [-2.5, 2.5]) {
     near.bar([x, 2, 0], [x, 0.04, 1.4], 0.025, white, 5);
     near.bar([x, 0.04, 0], [x, 0.04, 1.4], 0.025, white, 5);
    }
    near.bar([-2.5, 0.04, 1.4], [2.5, 0.04, 1.4], 0.025, white, 5);
   });
  });
 }

 for (const [u, v] of masts) {
  const [x, z] = spot(u, v);
  // Local x runs along the pitch; the lamps face it.
  k.at([x, k.height(x, z), z], -Math.atan2(along[1], along[0]), () => {
   k.post([0, 7.5, 0], 0.16, 0.09, 15, metal, 8);
   k.box([0, 15, 0], [2.4, 0.12, 0.12], metal);
   for (const s of [-0.85, 0, 0.85]) k.box([s, 14.72, 0], [0.55, 0.4, 0.3], 0xfff1d0, 'lamp');
  });
 }

 // The fence, near-only: a post at every ground point and a rail along the
 // top. Nothing here stops a walker.
 k.fine(near => {
  const run = (points: number[][], h: number) =>
   points.forEach(([u, v], i) => {
    const foot = point(u, v, lift);
    near.box([foot[0], foot[1] + h / 2, foot[2]], [0.07, h, 0.07], wire);
    const next = points[i + 2];
    if (i % 2 === 0 && next) {
     const end = point(next[0], next[1], lift);
     near.bar([foot[0], foot[1] + h, foot[2]], [end[0], end[1] + h, end[2]], 0.025, wire, 4);
    }
   });
  for (const u of [u0, u1])
   run(
    rows.map(v => [u, v]),
    fence[0]
   );
  for (const v of [v0, v1])
   run(
    us.map(u => [u, v]),
    fence[1]
   );
 });
}

export const place: Place = {draw};
