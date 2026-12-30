import type {Passage} from './passages';
import {Color} from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, service 1589598881 → footway 37300264.
// Hand the last 6.15 m of the driveway to the descending pedestrian ramp.
export function favargeApproach(r: Geography['roads'][number]) {
 return r.id === 1589598881 ? {...r, points: [r.points[0], [2272.5, -1794.78]], rim: [71.73, 68.98]} : r;
}

const step = 20 / 7;
export const favargeCut = (x: number, z: number, w = 1, h = 1) =>
 x < 2289.99 && x + w * step > 2270.01 && z < -1790 + 6 * step - 0.01 && z + h * step > -1790 - 3 * step + 0.01;

const u = Math.SQRT1_2,
 end = 13.6,
 width = 1.25;
const along = (x: number, z: number) => (x - 2277.28 + z + 1790.91) * u;
const across = (x: number, z: number) => (x - 2277.28 - z - 1790.91) * u;

// Interpreted section from the 496.4 and 494.3 m LN02 approaches.
// The floor drops to the surveyed street. The roof keeps the avenue's level.
const floor = (s: number) => 67.2 - (1.25 * s) / end;
const roof = (s: number) => 67.2 - (0.58 * s) / end;
// Both avenue footways (1482485270 and 1482453365) cross the bore.
// Keep their ribbons, surface traffic and the camera on top of the slab.
export function favargeDeck(x: number, z: number) {
 if (x < 2272 || x > 2292 || z < -1796 || z > -1776) return;
 const s = along(x, z);
 if (s >= -0.1 && s <= end && Math.abs(across(x, z)) < 5) return roof(s) + 2.76;
}
const at = (s: number, w: number, h = 0): Point => [2277.28 + (s + w) * u, floor(s) + h, -1790.91 + (s - w) * u];
const top = (s: number, w: number, h: number): Point => [at(s, w)[0], roof(s) + h, at(s, w)[2]];
export function favargeFloor(x: number, y: number, z: number) {
 if (x < 2271 || x > 2290 || z < -1797 || z > -1776) return;
 const s = along(x, z),
  w = across(x, z);
 if (s < 0) {
  if (s >= -6.3 && Math.abs(w - s * 0.105) < 1.25 - 0.075 * s) return 67.2 - 0.32 * s;
 } else if (Math.abs(w) <= width) {
  if (s > end) return 65.95 + ((s - end) * (w * 0.125 - 0.51)) / (17.99 - w - end);
  if (y < roof(s) + 2.45) return floor(s);
 }
}

export function favargePath(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const lining: Face = (a, b, c, d, tint) => {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let j = 0; j < 4; j++) colors.push(tint.r, tint.g, tint.b);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const stone = new Color(0xa59f92),
  path = new Color(0xb2ada2),
  bank = new Color(0x86877a);
 const rim = (i: number, j: number): Point => {
  const x = 2270 + i * step,
   z = -1790 + j * step;
  return [x, ground.height(x, z), z];
 };
 const fan = (a: Point, ...p: Point[]) => {
  for (let i = 1; i < p.length; i++) face(a, p[i - 1], p[i], a, bank);
 };
 const left = top(0, -width, 2.76),
  right = top(0, width, 2.76),
  south = top(end, -width, 2.76),
  east = top(end, width, 2.76);
 face(left, right, east, south, bank);
 lining(at(0, -width), at(0, width), at(end, width), at(end, -width), new Color(0x716a61));
 lining(top(0, -width, 2.45), top(0, width, 2.45), top(end, width, 2.45), top(end, -width, 2.45), new Color(0x514c45));
 for (const s of [0, end])
  face(top(s, -width, 2.45), top(s, width, 2.45), top(s, width, 2.76), top(s, -width, 2.76), stone);
 const a: Point = [2271.43, 69.16, -1793.46],
  b: Point = [2273.57, 69.16, -1796.1];
 const c = rim(7, 4.73),
  mid = rim(7, 4),
  d = rim(7, 3.49);
 // Keep the apron flat where its uphill corner meets the avenue's bank.
 const foot: Point = [d[0], Math.min(d[1], 2 * mid[1] - c[1]), d[2]];
 face(a, b, at(0, width), at(0, -width), path);
 const centre = at(end, 0);
 face(centre, at(end, width), foot, mid, path);
 face(centre, mid, c, at(end, -width), path);
 face(at(end, width), d, foot, foot, stone);
 // South of the apron the street's own bank starts one square inside the cut.
 const brow = rim(6, 4);
 for (const [w, p, q] of [
  [-width, a, brow],
  [width, b, d]
 ] as const) {
  lining(at(0, w), at(0, w, 0.19), at(end, w, 0.19), at(end, w), new Color(0x59554f));
  lining(at(0, w, 0.19), top(0, w, 2.28), top(end, w, 2.28), at(end, w, 0.19), new Color(0x958b7d));
  lining(top(0, w, 2.28), top(0, w, 2.45), top(end, w, 2.45), top(end, w, 2.28), new Color(0x696258));
  // Back the lining where the 1 m near plane can cut it on an oblique view.
  const back = w * 1.8;
  lining(at(0, back, -0.4), top(0, back, 2.76), top(end, back, 2.76), at(end, back, -0.4), stone);
  face(at(0, w), top(0, w, 2.76), p, p, stone);
  face(at(end, w), top(end, w, 2.76), q, q, stone);
 }
 fan(a, rim(0, -1), rim(0, -2), rim(0, -3), b);
 fan(b, rim(0, -3), rim(1, -3), rim(2, -3), right);
 fan(right, rim(2, -3), rim(3, -3), rim(4, -3), rim(5, -3), rim(6, -3), east);
 fan(east, rim(6, -3), rim(7, -3), rim(7, -2), rim(7, -1), rim(7, 0), rim(7, 1), rim(7, 2), rim(7, 3), d);
 fan(left, a, rim(0, -1), rim(0, 0), rim(0, 1), rim(0, 2), rim(0, 3), rim(0, 4), rim(0, 5), rim(0, 6), south);
 // The avenue's level ends at the bank above the street: rebuild the cut
 // squares there point for point, the bank and the low ground at its foot.
 fan(south, rim(0, 6), rim(1, 6), rim(2, 6), rim(3, 6), rim(4, 6), rim(5, 5), brow);
 const up = (p: Point, q: Point, r: Point, tint: Color) =>
  (q[2] - p[2]) * (r[0] - p[0]) > (q[0] - p[0]) * (r[2] - p[2]) ? face(p, q, r, p, tint) : face(p, r, q, p, tint);
 // Where an edge of those squares passes over the south edge of the apron.
 const sill = at(end, -width);
 const over = (p: Point, q: Point): Point => {
  const side = (r: Point) => (r[0] - sill[0]) * (c[2] - sill[2]) - (r[2] - sill[2]) * (c[0] - sill[0]),
   t = side(p) / (side(p) - side(q));
  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])];
 };
 const lip = over(brow, mid),
  toe = over(mid, rim(6, 5));
 for (const [p, q, r] of [
  [sill, brow, lip],
  [sill, lip, toe],
  [sill, toe, c]
 ])
  up(p, q, r, stone);
 face(mid, foot, d, d, stone);
 for (const [p, q, r] of [
  [brow, lip, toe],
  [brow, toe, rim(6, 5)],
  [toe, c, rim(7, 5)],
  [toe, rim(7, 5), rim(6, 5)],
  [rim(5, 5), rim(6, 5), brow],
  [rim(5, 5), rim(5, 6), rim(6, 5)],
  [rim(5, 5), rim(4, 6), rim(5, 6)],
  [rim(6, 5), rim(5, 6), rim(6, 6)],
  [rim(6, 5), rim(6, 6), rim(7, 5)],
  [rim(7, 6), rim(6, 6), rim(7, 5)]
 ])
  up(p, q, r, bank);
 // Support the downhill edge of 1482453365 where it leaves the slab.
 // Follow the rendered ribbon samples across the change in crossfall.
 let previous: Point | undefined;
 for (const [x, z] of [
  [2284.853, -1779.939],
  [2283.535, -1778.482],
  [2282.216, -1777.025],
  [2280.897, -1775.568],
  [2279.579, -1774.11],
  [2278.26, -1772.653]
 ]) {
  const edge: Point = [x, ground.height(x, z) + 0.1, z];
  if (previous) face(previous, edge, [x, 66, z], [previous[0], 66, previous[2]], stone);
  previous = edge;
 }
 return tunnelMesh('Passage de la Favarge', positions, colors, indices);
}

export const passage: Passage = {
 floor: [18, favargeFloor],
 deck: [4, favargeDeck],
 approach: [0, favargeApproach],
 portal: [0, ({open, minZ}) => open && (minZ === -1810 || minZ === -1790), favargeCut],
 draw: [14, favargePath, 200]
};
