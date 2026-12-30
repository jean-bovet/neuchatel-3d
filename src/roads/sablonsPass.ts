import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import type {TerrainGrid} from '../data/geography';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, 31728116 under the western station throat.
// swissALTI3D reads 476.1 to 476.2 m LN02 at the south mouth, 476.6 to 476.7
// at the north one and 479.1 on the track bed. SWISSIMAGE shows a paved
// apron about 3.2 m wide at the south wall. The rectangular section, the
// 2.2 m headroom, the inner dip and all finishes are inferred.
const length = 39.266,
 half = 1.6,
 north = 47.71,
 top = 50.3;
const along = (x: number, z: number) => (425.241 - x) * 0.41744 - (641.069 + z) * 0.9087;
const across = (x: number, z: number) => (x - 425.241) * 0.9087 - (641.069 + z) * 0.41744;
const at = (s: number, w: number, y: number): Point => [
 425.241 - 0.41744 * s + 0.9087 * w,
 y,
 -641.069 - 0.9087 * s - 0.41744 * w
];
// The south wall of the station ramp is 4.4 degrees off the square mouth.
const wall = (w: number, y: number) => at(-0.0763 * w, w, y);
const floor = (s: number) =>
 s < 4.5 ? 47.58 - 0.0622 * Math.max(s, 0) : 47.3 + (Math.max(0, Math.min(s, length) - 33) * (north - 47.3)) / 6.266;
const soffit = (s: number) => 49.5 + Math.max(0, s - 33) * 0.04;

// The two ramp wall bays over the mouth keep their upper courses and, at
// this offset along the wall, a jamb down to the pavement.
export const sablonsJamb = (u: number) => (u === 87 ? -0.8025 : u === 89 ? 0.8025 : undefined);
// The 1.4 m stub from the footway junction would climb the old bank.
export const sablonsPath = (id?: number) => id === 1169604182;
export const sablonsCut = (x: number, z: number) =>
 (z === -646 && (x === 418 || x === 422)) || (x === 422 && z === -650) || (z === -678 && (x === 406 || x === 410));
// One node keeps the bed above the bore beside the ramp wall. The other
// returns the smeared toe of the north wall to the surveyed street level.
export function sablonsGrade(t: TerrainGrid) {
 for (const [x, z, h] of [
  [422, -646, 50.05],
  [410, -678, 47.7]
 ])
  t.heights[((z - t.minZ) / 4) * t.columns + (x - t.minX) / 4] = 429 + h;
}

// Rail beds drop their shoulders to the ground. Under the bed slab behind
// the ramp wall that ground is the street, so hold it above the bore.
export function sablonsDeck(x: number, z: number) {
 if (x < 415 || x > 429 || z < -653 || z > -640.8) return;
 const s = along(x, z);
 if (s > 1.4 && s < 9.3 && Math.abs(across(x, z)) < 3.6) return 50.05;
}

// The north headwall stands on the mapped wall line between two edges of
// the ground grid. Its apron is paved to the kerb, with a gravel return to
// either end of the wall. The last triangle is the level ground beyond.
const sill = [-3.137, -half, half, 2.994].map((w, i) => at(length, w, i % 3 ? north : i ? 48.434 : 48.799)),
 toe: Point = [410, 47.7, -678],
 kerb: Point = [406, 47.59, -678],
 apron: Point[][] = [
  [sill[1], sill[2], toe],
  [sill[1], toe, kerb],
  [kerb, sill[0], sill[1]],
  [toe, sill[2], sill[3]],
  [[410, 47.76, -682], [414, 47.9, -682], toe]
 ];
const on = (x: number, z: number, from: number, to: number, plane?: boolean) => {
 for (const [a, b, c] of apron.slice(from, to)) {
  const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]),
   u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d,
   v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
  if (plane || (u >= 0 && v >= 0 && u + v <= 1)) return u * a[1] + v * b[1] + (1 - u - v) * c[1];
 }
};
// The three footways that meet at the north mouth end on its paving, not on
// the old bank still stored in the two opened ground cells. The eastern one
// stays level where its edge would climb the bank.
export function sablonsJoin(id: number | undefined, x: number, z: number) {
 const h =
  id === 32113180 && x > 410 && x < 414 && z > -682
   ? on(x, z, 4, 5, true)
   : id === 32113180 || id === 1169604173 || id === 1314736889
     ? on(x, z, 0, 2)
     : 0;
 return h ? h + 0.08 : undefined;
}

export function sablonsFloor(x: number, y: number, z: number) {
 if (x < 404 || x > 429 || z < -680 || z > -639) return;
 const s = along(x, z);
 if (s > length) return on(x, z, 0, 4);
 if (s >= 0 && Math.abs(across(x, z)) <= half + 0.001 && y < soffit(s)) return floor(s);
}

export function sablonsPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const stone = new Color(0xaca494),
  path = new Color(0xb5ada0),
  gravel = new Color(0x9b9a95);
 const rim = (x: number, z: number, lift = 0): Point => [x, ground.height(x, z) + lift, z];
 const paved = (w: number) => {
  const [x, , z] = wall(w, 0);
  return rim(x, z, 0.345);
 };
 // Floor, dado, wall and soffit share five stations. Daylight fades inward.
 const level = (s: number, k: number, w: number) =>
  k === 2 ? soffit(s) : (s ? floor(s) : paved(w)[1]) + (k ? 0.9 : 0);
 for (const [w, k, q, j, tint] of [
  [-half, 0, half, 0, 0x77716a],
  [-half, 2, half, 2, 0x4c4843],
  ...[-half, half].flatMap(w => [
   [w, 0, w, 1, 0x67625b],
   [w, 1, w, 2, 0xa39d92]
  ])
 ]) {
  const i = positions.length / 3,
   c = new Color(tint);
  for (const [s, light] of [
   [0, 1],
   [4.5, 0.8],
   [18.75, 0.55],
   [33, 0.8],
   [length, 1]
  ]) {
   positions.push(
    ...(s ? at(s, w, level(s, k, w)) : wall(w, level(s, k, w))),
    ...(s ? at(s, q, level(s, j, q)) : wall(q, level(s, j, q)))
   );
   for (let n = 0; n < 2; n++) colors.push(c.r * light, c.g * light, c.b * light);
  }
  // Wind every face towards the walker: the desktop contact shading
  // reads normals from front faces only.
  const flip = w < 0 === (w === q || k === 2) ? 1 : 0;
  for (let n = i; n < i + 8; n += 2) indices.push(n, n + 1 + flip, n + 2 - flip, n + 1, n + 3 - flip, n + 2 + flip);
 }
 // In orbit mode the metre-deep near plane can pass through the soffit.
 // Back it inside the bed, wider than the bore and below the ground.
 const i = positions.length / 3;
 for (const [s, w, y] of [
  [0.3, 3.2, 49.97],
  [30, 3.2, 49.97],
  [33, half, 49.97],
  [length, half, 49.78]
 ])
  positions.push(...at(s, -w, y), ...at(s, w, y));
 for (let n = 0; n < 8; n++) colors.push(0.07, 0.065, 0.06);
 for (const n of [i, i + 2, i + 4]) indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
 const fan = (tint: Color, a: Point, ...points: Point[]) => {
  for (let i = 1; i < points.length; i++) face(a, points[i - 1], points[i], a, tint);
 };
 // This corner of the opened ground reaches past the edge of the bed slab.
 fan(gravel, rim(422, -650), rim(422, -646), rim(426, -650));

 // North: a square headwall on the mapped wall line, returned to the
 // six ground vertices around the two opened cells.
 const [a, b, c, d] = sill.map(([x, , z]): Point => [x, top, z]);
 face(sill[1], sill[0], a, b, stone);
 face(sill[3], sill[2], c, d, stone);
 face(at(length, half, soffit(length)), at(length, -half, soffit(length)), b, c, stone);
 fan(gravel, a, sill[0], rim(406, -674), rim(410, -674), d);
 fan(gravel, d, rim(410, -674), rim(414, -674), rim(414, -678), sill[3]);
 apron.slice(0, 4).forEach(([a, b, c], i) => face(a, b, c, a, i < 2 ? path : gravel));
 const mesh = tunnelMesh('Sablons', positions, colors, indices);
 mesh.geometry.computeVertexNormals();
 return mesh;
}

export const passage: Passage = {
 floor: [15, sablonsFloor],
 deck: [6, sablonsDeck],
 grade: [2, sablonsGrade],
 skip: [1, sablonsPath],
 cut: [7, 'core', sablonsCut],
 join: [0, sablonsJoin],
 draw: [11, sablonsPass, 200]
};
