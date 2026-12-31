import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, 1218245281 → 111648400 → 111648398.
// SWISSIMAGE shows the alignment and the turn, not the cross section.
// Approximate 2 m clear width, 2.65 m minimum headroom. Fit between swissTLM3D
// and 0.5 m swissALTI3D at the south lip. Keep the north landing and crest.
export const immobilierePath = (id?: number) => id === 1218245281 || id === 111648398;
export const immobiliereCut = (x: number, z: number) =>
 (x >= -314 && x < -302 && z >= -310 && z < -298) || (x >= -318 && x < -298 && z >= -330 && z < -314);

const south = 43.15,
 north = 44.75,
 length = Math.hypot(5.24, 13.17),
 u = 13.17 / length,
 v = 5.24 / length;
// Keep the original soffit under the tracks as the floor falls away.
const clearance = (s: number) => 3.15 - 0.5 * (s / length);
const at = (s: number, w: number, h = 0): Point => [
 -308.35 - v * s + u * w,
 south + (north - south) * Math.min(1, s / length) + h,
 -305.26 - u * s - v * w
];
const left = at(length, -1),
 right = at(length, 1);
const back = at(length + 2, -1),
 turn = at(length + 2, 1);
const mix = (a: Point, b: Point, t: number): Point => [
 a[0] + t * (b[0] - a[0]),
 a[1] + t * (b[1] - a[1]),
 a[2] + t * (b[2] - a[2])
];
const level = ([x, , z]: Point, y: number): Point => [x, y, z];
// Leave a flat turn clear of the onward steps (373750006).
const nearEdge: Point = [-300.25, 47.14, -325.9],
 farEdge: Point = [-301.33, 47.14, -327.58],
 end = level(mix(right, nearEdge, 0.92), 47.14),
 far = level(mix(turn, farEdge, 0.92), 47.14);
const stair = (t: number) => north + 0.4 * Math.min(1, t * 2) + 1.99 * Math.max(0, 2 * t - 1);

export function immobiliereFloor(x: number, y: number, z: number) {
 if (x < -316 || x > -300 || z < -328 || z > -297) return;
 const s = -(x + 308.35) * v - (z + 305.26) * u,
  w = (x + 308.35) * u - (z + 305.26) * v;
 if (s >= 0 && s <= length + 2 && Math.abs(w) <= 1.001) {
  const h = at(s, 0)[1];
  if (s > length || y < h + clearance(s)) return h;
 }
 // The centre of the cut meets the existing lane at Y 42.904.
 if (s < 0 && z <= -298 && Math.abs(x + 308.35 - (z + 305.26) * 0.51) < 1.15)
  return south + ((south - 42.904) * s) / 8.12;
 // Project along the flight between the two landing centres.
 const t = ((x + 313.03) * 0.868 - (z + 319.73) * 0.497) / 14.1;
 if (t >= -0.01 && t <= 1.01 && Math.abs((x + 313.03) * 0.497 + (z + 319.73) * 0.868) < 1.03)
  return t > 0.92 && (x + 300.79) * 0.56 + (z + 326.74) * 0.83 < -0.56
   ? undefined
   : stair(Math.min(1, Math.max(t / 0.92, 0)));
}

export function immobiliere(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const paving = 0x625f59,
  stone = new Color(0x8e887c),
  path = new Color(paving),
  bank = new Color(0x496642);
 const lining: Face = (a, b, c, d, tint) => {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let j = 0; j < 4; j++) colors.push(tint.r, tint.g, tint.b);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const row = (s: number, side: number, lift: number) => at(s, side, lift < 0 ? clearance(s) : lift);
 for (const [w, h, q, k, c] of [
  [-1, 0, 1, 0, paving],
  [-1, -1, 1, -1, 0x37332d],
  ...[-1, 1].flatMap(w => [
   [w, 0, w, 0.24, 0x504b44],
   [w, 0.24, w, -1, 0x837968]
  ])
 ]) {
  lining(row(0, w, h), row(0, q, k), row(length, q, k), row(length, w, h), new Color(c));
 }

 const rim = (x: number, z: number): Point => [x, ground.height(x, z), z];
 const wall = (a: Point, b: Point, h = 47.85, k = h) => {
  face(a, b, level(b, k), level(a, h), stone);
 };
 // Stitch each retaining wall to every original 4 m edge vertex.
 const gravel = new Color(0x7e7c73);
 function fan(a: Point, ...points: Point[]) {
  for (let i = 1; i < points.length; i++) face(a, points[i - 1], points[i], a, a[2] > -310 ? gravel : bank);
 }
 for (const s of [0, length]) {
  const a = at(s, -1, clearance(s)),
   b = at(s, 1, clearance(s));
  wall(a, b);
  const z = s ? -314 : -310;
  fan(level(a, 47.85), level(b, 47.85), rim(s ? -310 : -306, z), rim(s ? -314 : -310, z));
 }
 const a = at(0, -1),
  b = at(0, 1);
 const p = rim(-305.76, -298),
  q = rim(-303.54, -298);
 p[1] += 0.07;
 q[1] += 0.07;
 const centre = rim(-304.65, -298);
 centre[1] += 0.07;
 face(a, at(0, 0), centre, p, path);
 face(at(0, 0), b, q, centre, path);
 for (const [r, t, x, m] of [
  [a, p, -314, -310],
  [b, q, -302, -306]
 ] as const) {
  wall(r, t, 47.85, t[1]);
  fan(level(r, 47.85), rim(m, -310), rim(x, -310), rim(x, -306), rim(x, -302), rim(x, -298), t);
 }
 const mid = rim(-306, -298);
 fan(p, mid, rim(-310, -298), rim(-314, -298));
 fan(q, rim(-302, -298), mid, p);
 const east = rim(-302.4, -295.7),
  west = rim(-304.34, -295.3);
 east[1] += 0.07;
 west[1] += 0.07;
 face(p, q, east, west, path);

 face(left, right, turn, back, path);
 wall(left, back);
 wall(back, turn);
 // Back the outside corner beyond the near plane of a wide camera.
 // Extend into the bore so the return still overlaps the lining.
 wall(at(length - 3, -2, -1), at(length + 2, -2, -1));
 wall(at(length + 2, -2, -1), back);
 // Drop the footing below the entire flight including the shallow run.
 wall(right, level(end, right[1]), 47.85, end[1]);
 wall(turn, level(far, turn[1]), 47.85, far[1]);
 // A metre-wide camera near plane can slice the inner face at the turn.
 // Give the retaining wall a back below the bank as well.
 for (const [a, b, side] of [
  [right, end, 1],
  [turn, far, -1]
 ] as const) {
  const outer = ([x, , z]: Point): Point => [x + side * 0.3, 44.75, z + side * 0.52];
  wall(outer(a), outer(b), 47.84, 47.13);
  const h = side < 0 ? 49.25 : 47.85,
   k = side < 0 ? 49.55 : b[1];
  if (side < 0) {
   // Raise only the downhill-facing masonry, leaving the terrain seam in place.
   wall(level(a, 47.85), b, h, k);
   wall(level(outer(b), 47.13), level(outer(a), 47.84), k, h);
   wall(b, level(outer(b), 47.13), k);
   wall(level(outer(a), 47.84), level(a, 47.85), h);
  }
  face(level(a, h), level(b, k), level(outer(b), k - 0.01), level(outer(a), h - 0.01), stone);
 }
 const top = (p: Point) => level(p, 47.85);
 fan(top(left), rim(-314, -314), rim(-318, -314), rim(-318, -318), top(back));
 fan(top(back), rim(-318, -318), rim(-318, -322), rim(-318, -326), rim(-318, -330), top(turn));
 fan(top(turn), rim(-318, -330), rim(-314, -330), rim(-310, -330), rim(-306, -330), far);
 face(end, far, farEdge, nearEdge, path);
 fan(farEdge, far, rim(-306, -330), rim(-302, -330), rim(-298, -330), nearEdge);
 fan(nearEdge, rim(-298, -330), end);
 fan(end, rim(-298, -330), rim(-298, -326), rim(-298, -322), top(right));
 fan(top(right), rim(-298, -322), rim(-298, -318), rim(-298, -314), rim(-302, -314), rim(-306, -314), rim(-310, -314));
 const step = (t: number, h: number) => [level(mix(right, end, t), h), level(mix(turn, far, t), h)];
 // The rail follows the landing and then the pitch of the stair, clear of the wall.
 const iron = new Color(0x393e40);
 const rail = (t: number, h: number, w = 0.06) => {
  const [a, b] = step(t, stair(t) + h);
  return mix(b, a, w);
 };
 for (let j = 0; j < 8; j++) {
  const t = j / 8,
   next = (j + 1) / 8;
  face(rail(t, 0.9), rail(next, 0.9), rail(next, 0.96), rail(t, 0.96), iron);
  face(rail(t, 0.96), rail(next, 0.96), rail(next, 0.96, 0.03), rail(t, 0.96, 0.03), iron);
  for (const s of j === 7 ? [t, next] : [t]) face(rail(s, 0.9, 0), rail(s, 0.9), rail(s, 0.96), rail(s, 0.96, 0), iron);
 }
 for (let i = 0; i < 13; i++) {
  const t = i ? 0.5 + (i - 1) / 24 : 0,
   next = 0.5 + i / 24;
  const [l, r] = step(t, stair(t)),
   [j, k] = step(next, stair(next));
  const [m, n] = step(t, stair(next));
  if (i) face(l, r, n, m, stone);
  // A narrow nose makes each drop readable when descending.
  if (i) face(m, n, mix(n, k, 0.09), mix(m, j, 0.09), stone);
  face(i ? mix(m, j, 0.09) : l, i ? mix(n, k, 0.09) : r, k, j, path);
 }
 return tunnelMesh('Immobilière', positions, colors, indices);
}

export const passage: Passage = {
 floor: [7, immobiliereFloor],
 skip: [0, immobilierePath],
 cut: [6, 'core', immobiliereCut],
 draw: [6, immobiliere, 200]
};
