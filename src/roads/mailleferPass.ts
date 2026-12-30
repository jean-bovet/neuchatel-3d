import type {Passage} from './passages';
import {Color, ShapeUtils, Vector2} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, color: Color) => void;

// © OpenStreetMap contributors 169825401 → 169825389 → 169825391.
// SWISSIMAGE shows two parallel flights turning across the tracks.
// The height samples halfway down are 473.3 / 473.5 LN02 and the crest
// reads 475.2. Estimate a common 472.15 landing and 2.55 m clear height.
// s crosses the tracks, t runs up both flights towards the east.
export const mailleferSteps = [169825401, 169825391];
const length = Math.hypot(7.55, 11.57),
 u = 7.55 / length,
 v = 11.57 / length;
const floor = 43.15,
 roof = floor + 2.55,
 half = 1.15;
const at = (s: number, t: number, y: number): Point => [-1910.38 + s * u + t * v, y, 698.17 + s * v - t * u];
// Rectangles in the 7-by-7 refined street cells, relative to (-1910,690).
const grid = 20 / 7;
const ends = [
 {s: 0, sign: 1, run: 9.52, top: 46.63, x: -1, z: 0, w: 5},
 {s: length, sign: -1, run: 8.95, top: 46.43, x: 1, z: 4, w: 5}
];

export function mailleferCut(x: number, z: number, w = 1, h = 1) {
 if (z < 690 || z > 712 || x > -1893) return false;
 const i = Math.round((x + 1910) / grid),
  j = Math.round((z - 690) / grid);
 return ends.some(e => i < e.x + e.w && i + w > e.x && j < e.z + 4 && j + h > e.z);
}

export function mailleferFloor(x: number, y: number, z: number) {
 if (x < -1913 || x > -1893 || z < 690 || z > 712) return;
 const s = (x + 1910.38) * u + (z - 698.17) * v,
  t = (x + 1910.38) * v - (z - 698.17) * u;
 if (s >= half && s <= length - half && Math.abs(t) <= half && y < roof) return floor;
 for (const e of ends) {
  if (Math.abs(s - e.s) <= half && t >= -half && t <= e.run + 0.02)
   return floor + (e.top - floor) * Math.max(0, (t - half) / (e.run - half));
 }
}

export function mailleferPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const lining: Face = (a, b, c, d, tint) => {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let k = 0; k < 4; k++) colors.push(tint.r, tint.g, tint.b);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const wall = new Color(0x99968c),
  paving = new Color(0xbfb9aa),
  edge = new Color(0xe6dfcf),
  iron = new Color(0x494e50);
 const a = half,
  b = length - half;
 const span = (t: number, y: number, q: number, h: number, color: number) =>
  lining(at(a, t, y), at(b, t, y), at(b, q, h), at(a, q, h), new Color(color));
 span(-half, floor, half, floor, 0x5e5a52);
 span(-half, roof, half, roof, 0x393736);
 span(-2, roof + 0.4, 2, roof + 0.4, 0x393736);
 for (const t of [-half, half]) {
  span(t * 1.8, floor - 0.5, t * 1.8, roof + 0.4, 0x66635b);
  span(t, floor, t, floor + 0.3, 0x484740);
  span(t, floor + 0.3, t, roof, 0x817d73);
  span(t * 0.96, roof - 0.24, t * 0.96, roof - 0.17, 0xd2c8a6);
 }
 for (const e of ends) {
  const p = (d: number, t: number, y = e.top): Point => at(e.s + d * e.sign, t, y);
  const l = -half,
   r = half,
   end = e.run;
  // Rejoin every vertex along the cut perimeter, leaving the original
  // ground samples for the railway, trains and street above.
  const rim: Point[] = [];
  const vertex = (i: number, j: number) => {
   const x = -1910 + (e.x + i) * grid,
    z = 690 + (e.z + j) * grid;
   rim.push([x, ground.height(x, z), z]);
  };
  for (let i = 0; i < e.w; i++) vertex(i, 0);
  for (let j = 0; j < 4; j++) vertex(e.w, j);
  for (let i = e.w; i > 0; i--) vertex(i, 4);
  for (let j = 4; j > 0; j--) vertex(0, j);
  // Bring the paving down to the track bed along the back of the well.
  const low = (d: number) => {
   const [x, , z] = p(d, l);
   return p(d, l, ground.height(x, z));
  };
  const hole = [low(l), low(r), p(r, end), p(l, end)];
  const asphalt = new Color(e.sign > 0 ? 0x747574 : 0x555659);
  const all = rim.concat(hole);
  const plane = ([x, , z]: Point) => new Vector2(x, z);
  for (const [i, j, k] of ShapeUtils.triangulateShape(rim.map(plane), [hole.map(plane)]))
   face(all[i], all[j], all[k], all[k], asphalt);

  face(p(l, l, floor), p(r, l, floor), p(r, r, floor), p(l, r, floor), paving);
  // A pale kick strip marks the turn from the darker passage at night.
  const toe = l + 0.02;
  lining(p(toe, l, floor), p(toe, r, floor), p(toe, r, floor + 0.16), p(toe, l, floor + 0.16), new Color(0x80735e));
  // Solid returns behind the lining keep a wide near plane inside
  // masonry at either turn. The low parapet wraps the open stairwell.
  const side = (d: number, t: number, f: number, g: number, base = floor) => {
   const outside = (h: number) => p(d * 1.32, t === l ? l * 1.32 : t, h);
   const far = (h: number) => p(f * 1.32, g === l ? l * 1.32 : g, h);
   const cap = e.top + 0.21;
   face(p(d, t, base), p(f, g, base), p(f, g, cap), p(d, t, cap), wall);
   face(outside(base), far(base), far(cap), outside(cap), wall);
   face(p(d, t, cap), p(f, g, cap), far(cap), outside(cap), edge);
   face(far(cap), p(f, g, cap), p(f, g, e.top - 0.3), far(e.top - 0.3), wall);
   for (const h of [0.45, 0.78, 1.02])
    face(p(d, t, e.top + h), p(f, g, e.top + h), p(f, g, e.top + h + 0.065), p(d, t, e.top + h + 0.065), iron);
   const n = Math.ceil(Math.hypot(d - f, t - g) / 1.6);
   for (let i = 0; i <= n; i++) {
    const x = d + ((f - d) * i) / n,
     z = t + ((g - t) * i) / n;
    face(
     p(x - 0.034, z - 0.034, cap),
     p(x + 0.034, z + 0.034, cap),
     p(x + 0.034, z + 0.034, e.top + 1.08),
     p(x - 0.034, z - 0.034, e.top + 1.08),
     iron
    );
   }
  };
  side(l, l, r, l);
  side(l, l, l, end);
  side(r, l, r, r, roof);
  side(r, r, r, end);
  const n = 21;
  for (let i = 0; i < n; i++) {
   const t = r + ((end - r) * i) / n,
    q = r + ((end - r) * (i + 1)) / n;
   const y = floor + ((e.top - floor) * i) / n,
    h = floor + ((e.top - floor) * (i + 1)) / n;
   face(p(l, t, y), p(r, t, y), p(r, t, h), p(l, t, h), wall);
   face(p(l, t, h), p(r, t, h), p(r, t + 0.05, h), p(l, t + 0.05, h), edge);
   face(p(l, t + 0.05, h), p(r, t + 0.05, h), p(r, q, h), p(l, q, h), paving);
  }
 }
 return tunnelMesh('Maillefer', positions, colors, indices);
}

export const passage: Passage = {
 floor: [22, mailleferFloor],
 portal: [2, ({open, minZ}) => open && minZ >= 690 && minZ <= 710, mailleferCut],
 surface: [2, mailleferSteps],
 draw: [18, mailleferPass, 200]
};
