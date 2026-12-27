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
// Ease onto the higher rendered Favarge bank before the marked crossing.
const floor = (s: number) => 67.2 - (0.58 * s) / end;
// Both avenue footways (1482485270 and 1482453365) cross the bore.
// Keep their ribbons, surface traffic and the camera on top of the slab.
export function favargeDeck(x: number, z: number) {
 if (x < 2272 || x > 2292 || z < -1796 || z > -1776) return;
 const s = along(x, z);
 if (s >= -0.1 && s <= end && Math.abs(across(x, z)) < 5) return floor(s) + 2.76;
}
const at = (s: number, w: number, h = 0): Point => [2277.28 + (s + w) * u, floor(s) + h, -1790.91 + (s - w) * u];
export function favargeFloor(x: number, y: number, z: number) {
 if (x < 2271 || x > 2290 || z < -1797 || z > -1776) return;
 const s = along(x, z),
  w = across(x, z);
 if (s < 0) {
  if (s >= -6.3 && Math.abs(w - s * 0.105) < 1.25 - 0.075 * s) return 67.2 - 0.32 * s;
 } else if (Math.abs(w) <= width) {
  if (s > end) return 66.62 + ((s - end) * (0.45 + w * 0.38)) / (17.99 - w - end);
  if (y < floor(s) + 2.45) return floor(s);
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
 const left = at(0, -width, 2.76),
  right = at(0, width, 2.76),
  south = at(end, -width, 2.76),
  east = at(end, width, 2.76);
 face(left, right, east, south, bank);
 for (const [h, c] of [
  [0, 0x716a61],
  [2.45, 0x514c45]
 ]) {
  lining(at(0, -width, h), at(0, width, h), at(end, width, h), at(end, -width, h), new Color(c));
 }
 for (const s of [0, end])
  face(at(s, -width, 2.45), at(s, width, 2.45), at(s, width, 2.76), at(s, -width, 2.76), stone);
 const a: Point = [2271.43, 69.16, -1793.46],
  b: Point = [2273.57, 69.16, -1796.1];
 const c = rim(7, 4.73),
  d = rim(7, 3.49);
 face(a, b, at(0, width), at(0, -width), path);
 const centre = at(end, 0);
 face(centre, at(end, width), d, rim(7, 4), path);
 face(centre, rim(7, 4), c, at(end, -width), path);
 for (const [w, p, q] of [
  [-width, a, c],
  [width, b, d]
 ] as const) {
  for (const [h, k, tint] of [
   [0, 0.19, 0x59554f],
   [0.19, 2.28, 0x958b7d],
   [2.28, 2.45, 0x696258]
  ])
   lining(at(0, w, h), at(0, w, k), at(end, w, k), at(end, w, h), new Color(tint));
  // Back the lining where the 1 m near plane can cut it on an oblique view.
  const back = w * 1.8;
  lining(at(0, back, -0.4), at(0, back, 2.76), at(end, back, 2.76), at(end, back, -0.4), stone);
  face(at(0, w), at(0, w, 2.76), p, p, stone);
  face(at(end, w), at(end, w, 2.76), q, q, stone);
 }
 fan(a, rim(0, -1), rim(0, -2), rim(0, -3), b);
 fan(b, rim(0, -3), rim(1, -3), rim(2, -3), right);
 fan(right, rim(2, -3), rim(3, -3), rim(4, -3), rim(5, -3), rim(6, -3), east);
 fan(east, rim(6, -3), rim(7, -3), rim(7, -2), rim(7, -1), rim(7, 0), rim(7, 1), rim(7, 2), rim(7, 3), d);
 fan(left, a, rim(0, -1), rim(0, 0), rim(0, 1), rim(0, 2), rim(0, 3), rim(0, 4), rim(0, 5), rim(0, 6), south);
 fan(south, rim(0, 6), rim(1, 6), rim(2, 6), rim(3, 6), rim(4, 6), rim(5, 6), rim(6, 6), rim(7, 6), rim(7, 5), c);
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
