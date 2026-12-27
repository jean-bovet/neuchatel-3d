import * as T from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {roadOffsets} from './rail.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;
type Row = [Point, Point];

// © OpenStreetMap contributors. Take over the final open segments of the
// slip and A5 together, and hand back to 24641564 before the Monruz cut.
export function falaisesApproach(r: Geography['roads'][number]) {
 const n = r.id === 43145606 ? 2 : r.id === 32520979 ? 1 : r.id === 1150911147 ? 2 : 0;
 return n ? {...r, points: r.points.slice(0, -n)} : r;
}

// SWISSIMAGE shows one flared slot, not a pier between 40388446 and
// 40388444. Swiss height service LN02 minus 429 m on the open roads.
// Interpolate through the cover to the common 1394048674 exit.
function end(x: number, z: number, h: number, w: number, a: number, b: number): Row {
 const [u, v] = roadOffsets(
  [
   [0, 0],
   [a, b]
  ],
  w
 )[0];
 return [
  [x - u, h, z - v],
  [x + u, h, z + v]
 ];
}
const main = end(2105.5, -926.12, 2.3, 3.5, 6.29, -16.97);
const slip = end(2113.71, -927.25, 2.5, 2.1, 2.64, -20.07);
const rows: Row[] = [
 [main[0], slip[1]],
 end(2112.9, -943.58, 2.38, 6.5, 0.21, -1),
 end(2116.2, -960, 2.6, 6.2, 0.2, -1),
 end(2118.25, -969.8, 2.7, 5.95, 0.18, -1),
 end(2120.3, -981, 2.82, 5.6, 0.18, -1),
 end(2122.48, -991.98, 2.94, 5.25, 0.18, -1),
 end(2122.98, -994.94, 2.97, 5.2, 0.19, -1),
 end(2125.2, -1004, 3, 5, 0.22, -1),
 end(2130.23, -1023.67, 3.2, 3.5, 7.88, -42.27)
];
const entry = 3,
 exit = 6,
 last = rows.length - 1;
const mix = (a: Point, b: Point, t: number, h = 0): Point => [
 a[0] + t * (b[0] - a[0]),
 a[1] + t * (b[1] - a[1]) + h,
 a[2] + t * (b[2] - a[2])
];

// Restore the measured 438.8–439 m ring where street grading otherwise
// drags its southeast edge down to the lower road.
export function falaisesBank(p: Float32Array) {
 for (let i = 0; i < p.length; i += 3) {
  const x = p[i],
   z = p[i + 2];
  if (x < 2103 || x > 2136 || z < -1006 || z > -957) continue;
  const d = Math.max(0, 2111 - x, x - 2130, z + 970, -996 - z);
  p[i + 1] = Math.max(p[i + 1], 9.85 - 0.72 * d);
 }
}

// The same convex strips select the low camera and cut the terrain.
function edges([a, b]: Row, [c, d]: Row) {
 const corners = [a, b, d, c];
 return corners.map(([x, , z], j) => {
  const [u, , v] = corners[(j + 1) % 4];
  return [x, z, v - z, x - u];
 });
}
const spans = rows.slice(1).flatMap((next, i) => {
 if (i) return [{i, bounds: edges(rows[i], next)}];
 // The incoming network ends have different normals. Keep both seams
 // exactly on their edges, including the small wedge between them.
 const p = mix(...next, 0.53),
  q = mix(...next, 0.68);
 return [edges(main, [next[0], p]), edges([main[1], slip[0]], [p, q]), edges(slip, [q, next[1]])].map(bounds => ({
  i,
  bounds
 }));
});
export const falaisesOpening =
 'if(metres.x>2100.&&metres.x<2136.&&metres.y< -924.&&metres.y> -1026.){' +
 spans
  .map(({bounds, i}) =>
   i >= entry && i < exit
    ? ''
    : 'if(' +
      bounds
       .map(
        ([x, z, u, v]) => `dot(metres-vec2(${x.toFixed(5)},${z.toFixed(5)}),vec2(${u.toFixed(5)},${v.toFixed(5)}))>=0.`
       )
       .join('&&') +
      ') discard;'
  )
  .join('') +
 '}';

export function falaisesFloor(x: number, y: number, z: number) {
 if (x < 2100 || x > 2136 || z < -1026 || z > -924 || y > 8.1) return;
 for (const {i, bounds} of spans) {
  if (bounds.some(([a, b, u, v]) => (x - a) * u + (z - b) * v < -0.001)) continue;
  const a = mix(...rows[i], 0.5),
   b = mix(...rows[i + 1], 0.5);
  const h = a[1] + ((b[1] - a[1]) * (z - a[2])) / (b[2] - a[2]);
  if (y >= h - 1 && y < h + 4.8) return h;
 }
}

export function falaises(ground: Pick<CameraGround, 'height'>, face: Face) {
 const pos: number[] = [],
  rgb: number[] = [],
  idx: number[] = [];
 const stone = new T.Color(0x85847e),
  trim = new T.Color(0xbdbbb2);
 const levels = (p: Point) => ground.height(p[0], p[2]);
 const join = (p: Point): Point => [p[0], levels(p) + 0.115, p[2]];
 const at = (i: number, t: number, h = 0) => {
  const [a, b] = rows[i];
  if (i === last) return mix(join(a), join(b), t, h);
  if (i === 0) {
   const [l, m, n, r] = [...main, ...slip].map(join);
   if (t <= 0.53) return mix(l, m, t / 0.53, h);
   if (t >= 0.68) return mix(n, r, (t - 0.68) / 0.32, h);
   return mix(m, n, (t - 0.53) / 0.15, h);
  }
  return mix(a, b, t, h);
 };
 for (let i = 0; i < last; i++) {
  const inside = i >= entry && i < exit;
  function strip(u: number, v: number, h: number, k: number, color: number, light = false) {
   const points: Row[] = [i, i + 1].map(j => [at(j, u, h), at(j, v, k)]);
   const tint = new T.Color(color);
   if (!inside) return face(...points[0], points[1][1], points[1][0], tint);
   const n = pos.length / 3;
   for (const [j, row] of points.entries()) {
    const f = light ? 1.4 : i + j === entry || i + j === exit ? 0.74 : 0.38;
    for (const p of row) {
     pos.push(...p);
     rgb.push(f * tint.r, f * tint.g, f * tint.b);
    }
   }
   idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  for (const [a, b] of [
   [0, 0.53],
   [0.53, 0.68],
   [0.68, 1]
  ])
   strip(a, b, 0, 0, 0x606265);
  for (const s of [0, 1]) {
   const sign = 1 - 2 * s;
   strip(s, s + sign * 0.055, 0.15, 0, 0xaaa9a1);
   strip(s + sign * 0.087, s + sign * 0.1, 0.024, 0.024, 0xf5f2e3);
   if (inside) {
    strip(s, s, 0.15, 4.8, 0xbdbab3);
    strip(s + sign * 0.21, s + sign * 0.23, 4.76, 4.76, 0xffebbf, true);
   } else {
    const wall = (j: number, top: boolean) => {
     const p = at(j, s);
     p[1] = top
      ? Math.max(p[1] + 0.45, levels(p) + 0.2, j === entry || j === exit ? 9.95 : 0)
      : Math.min(p[1], levels(p)) - 0.25;
     return p;
    };
    face(wall(i, false), wall(i + 1, false), wall(i + 1, true), wall(i, true), stone);
   }
  }
  if (inside) strip(0, 1, 4.8, 4.8, 0x494a48);
  // Two main lanes and a painted taper. The slip line ends at the
  // mapped confluence instead of extending a third lane through the exit.
  const line = (j: number) => Math.min(0.5, 0.292 + 0.043 * j);
  const nose = (j: number) => 0.68 + 0.043 * j;
  const taper = (j: number) => (j === 0 ? 0.53 : j === 1 ? 0.645 : nose(j));
  for (const t of i < 2 ? [line, nose, taper] : i < exit - 1 ? [line, nose] : [line]) {
   const mark = (j: number, w: number) => at(j, t(j) + w, 0.035);
   const a = mark(i, -0.007),
    b = mark(i, 0.007);
   const f = t === line ? 0.52 : 1;
   face(a, b, mix(b, mark(i + 1, 0.007), f), mix(a, mark(i + 1, -0.007), f), trim);
  }
 }
 // Approximate concrete brows. Round the exposed corners in plan,
 // with a deeper return on the wider approach.
 for (const i of [entry, exit]) {
  const lip = (t: number, h: number) =>
   mix(at(i, t, h), at(i === entry ? i - 1 : i + 1, t, h), 0.035 + 0.46 * (2 * t - 1) ** 4);
  for (let j = 0; j < 10; j++) {
   const a = j / 10,
    b = (j + 1) / 10;
   face(at(i, a, 4.8), at(i, b, 4.8), lip(b, 4.8), lip(a, 4.8), stone);
   face(lip(a, 4.8), lip(b, 4.8), lip(b, 6.8), lip(a, 6.8), stone);
   face(lip(a, 6.8), lip(b, 6.8), lip(b, 7.18), lip(a, 7.18), trim);
   face(lip(a, 7.18), lip(b, 7.18), at(i, b, 7.18), at(i, a, 7.18), stone);
  }
 }
 return tunnelMesh('A5 · Giratoire des Falaises', pos, rgb, idx);
}
