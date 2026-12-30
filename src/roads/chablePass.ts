import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors 1353881836 → 49771177 → 49771173.
// Distances run downhill from the mapped north entrance. The last
// uphill survey sample rises onto the bank. Use the junction above it.
const length = Math.hypot(6.7, 11.02),
 u = 6.7 / length,
 v = 11.02 / length;
const at = (s: number, w: number, y: number): Point => [2726.83 + s * u + w * v, y, -1952.87 + s * v - w * u];
const along = (x: number, z: number) => (x - 2726.83) * u + (z + 1952.87) * v;
const across = (x: number, z: number) => (x - 2726.83) * v - (z + 1952.87) * u;
const step = 20 / 7,
 west = 2730 - 3 * step,
 north = -1950 - 2 * step;

// Six by five cells of the existing refined approach grid. Reject merged
// rectangles too, before the terrain simplifier can span the opening.
export function chableCut(x: number, z: number, w = 1, h = 1) {
 return (
  x < west + 6 * step - 0.01 && x + w * step > west + 0.01 && z < north + 5 * step - 0.01 && z + h * step > north + 0.01
 );
}

// Approximate split flights and landing. The long lower run has a small
// fall to meet the ordinary 18 cm path lift on the surveyed 42.4 m grade.
const floor = (s: number) =>
 43.36 -
 0.5 * Math.min(0, s) -
 0.64 * Math.max(0, Math.min(1, (s - 1) / 1.6)) -
 0.14 * Math.max(0, (s - 2.6) / (length - 2.6));
export function chableFloor(x: number, y: number, z: number) {
 if (x < 2723 || x > 2735 || z < -1957 || z > -1941 || Math.abs(across(x, z)) > 1.01) return;
 const s = along(x, z);
 if (s >= 0 && s <= 11.6 && y >= 45.85) return;
 if (s >= -3.1 && s <= length + 0.01) return floor(Math.max(-2.56, s));
}

// Camera minimum only. Feeding this back into the rail sampler would
// raise both existing bridge ways by the ballast offset a second time.
export function chableDeck(x: number, z: number) {
 if (x < 2721 || x > 2739 || z < -1955 || z > -1940) return;
 const s = along(x, z);
 if (s >= 2.6 && s <= 10.3 && Math.abs(across(x, z)) < 7) return 46.6;
}

export function chablePass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const lining: Face = (a, b, c, d, tint) => {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let j = 0; j < 4; j++) colors.push(tint.r, tint.g, tint.b);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const stone = new Color(0xaaa18f),
  bank = new Color(0x7d865f),
  gravel = new Color(0x777367),
  path = new Color(0xbcb7ab);
 const strip = (draw: Face, a: number, b: number, h: number, k: number, c: Color) =>
  draw(at(a, -1, h), at(a, 1, h), at(b, 1, k), at(b, -1, k), c);
 const end = 11.6,
  top = 46.35,
  roof = 45.85;
 strip(lining, 0, end, roof, roof, new Color(0x49443d));
 strip(face, 0, end, top, top, gravel);
 strip(lining, 0, 1, floor(0), floor(1), new Color(0x777268));
 strip(lining, 2.6, end, floor(2.6), floor(end), new Color(0x71695e));
 strip(face, end, length, floor(end), floor(length), path);
 face([2724.52, 44.65, -1955.15], [2726.32, 44.65, -1956.03], at(-2.56, 1, 44.64), at(-2.56, -1, 44.64), path);
 for (const [start, run, count] of [
  [-2.56, 0.32, 8],
  [1, 0.4, 4]
 ]) {
  const draw = start < 0 ? face : lining;
  for (let i = 0; i < count; i++) {
   const a = start + i * run,
    b = a + run,
    y = floor(b);
   strip(draw, a, a, floor(a), y, gravel);
   strip(draw, a, b - 0.04, y, y, start < 0 ? path : stone);
   strip(draw, b - 0.04, b, y, y, gravel);
  }
 }
 const rim = (i: number, j: number): Point => {
  const x = west + i * step,
   z = north + j * step;
  return [x, ground.height(x, z), z];
 };
 function fan(a: Point, ...points: Point[]) {
  for (let i = 1; i < points.length; i++) face(a, points[i - 1], points[i], a, bank);
 }
 for (const side of [-1, 1]) {
  const wall = (draw: Face, w: number, a: number, b: number, h: number, k: number, c: Color) =>
   draw(at(a, w, 42), at(b, w, 42), at(b, w, k), at(a, w, h), c);
  lining(at(0, side, 43.54), at(end, side, 42.9), at(end, side, top), at(0, side, top), new Color(0x918773));
  wall(lining, side, 0, end, 43.54, 42.9, new Color(0x615b52));
  // Back the lining beyond the 1 m camera near plane.
  wall(lining, side * 2.2, 0.6, end - 0.35, top, top, new Color(0x918773));
  wall(face, side, -2.56, 0, 44.64, 44.9, stone);
  wall(face, side, end, 12.65, 43.2, floor(12.65), stone);
  // Close both ends of the abutment where the bank falls below the span.
  wall(face, side * 11, 2.6, 10.2, top, top, stone);
  const a = at(0, side, 44.52),
   b = at(end, side, 42.51),
   p = at(-2.56, side, 44.64),
   q = at(12.65, side, floor(12.65));
  const edge = side < 0 ? 0 : 6,
   mid = side < 0 ? 4 : 1;
  fan(
   a,
   p,
   ...(side < 0 ? [rim(0, 0)] : [rim(2, 0), rim(3, 0), rim(4, 0), rim(5, 0), rim(6, 0)]),
   ...Array.from({length: mid}, (_, i) => rim(edge, i + 1))
  );
  // Drop the hidden bank below the backing, so a close side view
  // cannot expose grass through the camera's clipped front wall.
  fan(rim(edge, mid), a, at(6.4, side, 41), b);
  fan(
   b,
   rim(edge, mid),
   ...Array.from({length: 5 - mid}, (_, i) => rim(edge, mid + i + 1)),
   ...(side < 0 ? [rim(1, 5), rim(2, 5), rim(3, 5)] : [rim(5, 5)]),
   q
  );
 }
 // The second rim vertex projects inside the stair width. Join it to
 // the upper landing only, so the bank cannot cover the first treads.
 fan(at(-2.56, -1, 44.64), rim(0, 0), rim(1, 0), rim(2, 0), at(-2.56, 1, 44.64));
 fan(rim(4, 5), rim(3, 5), at(12.65, -1, floor(12.65)), at(12.65, 1, floor(12.65)), rim(5, 5));
 for (const s of [0, end]) {
  strip(face, s, s, roof, top - 0.12, stone);
  strip(face, s, s, top - 0.12, top, gravel);
  for (const side of [-1, 1]) {
   const wing = s ? 10.2 : 2.6;
   face(at(s, side, 41), at(wing, side * 11, 41), at(wing, side * 11, top - 0.12), at(s, side, top - 0.12), stone);
   face(at(s, side, top - 0.12), at(wing, side * 11, top - 0.12), at(wing, side * 11, top), at(s, side, top), gravel);
   face(at(s, side, top), at(wing, side * 11, top), at(6.4, side * 11, top), at(6.4, side, top), gravel);
  }
 }
 return tunnelMesh('Châble', positions, colors, indices);
}

export const passage: Passage = {
 floor: [30, chableFloor],
 gap: [9, (road, i) => road.id === 1353881836 && i === road.points.length - 1],
 minimum: [4, chableDeck],
 portal: [4, ({open, minZ}) => open && minZ >= -1970 && minZ <= -1950, chableCut],
 draw: [26, chablePass, 200]
};
