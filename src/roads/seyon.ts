import type {Passage} from './passages';
import * as T from 'three';
import {tunnelMesh} from './tunnelMesh.ts';
import type {Geography} from '../data/geography';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// The four lips follow the 20/7 m street grid. Approximate LN02 levels
// above 429 m from the clear road either side and beside the gallery.
const step = 20 / 7;
const lips = [
 [-2050, -1990 + 3 * step, 190.1, -1],
 [-1961.4, -1150, 144, 1],
 [-1934.86, -1090 + 2 * step, 140.6, -1],
 [-1596.2, -130 + 4 * step, 91.8, 1]
];
const axis: Point[] = [];
const ends: number[] = [];
const joins = [
 [-2047.0, -1988],
 [-1594.31, -112]
];

// Stop the draped surface roads before their edges sample the upper lip.
export function seyonApproach(r: Geography['roads'][number]) {
 if (axis.length && r.id === 43967777) return {...r, points: [...r.points.slice(0, -1), joins[0]]};
 if (axis.length && r.id === 24453540) return {...r, points: [joins[1], ...r.points.slice(1)]};
 return r;
}
const slope = (i: number) => (axis[i + 1][0] - axis[i][0]) / (axis[i + 1][2] - axis[i][2]);

export function seyonGrades(roads: Geography['roads']) {
 const ways = [147233731, 1343526344, 1343526343, 865754600].map(id => roads.find(r => r.id === id));
 axis.length = ends.length = 0;
 if (ways.some(w => !w)) return roads;
 for (const [i, [x, z, h]] of lips.entries()) {
  axis.push([x, h + 0.115, z]);
  ends.push(axis.length - 1);
  if (i === 3) break;
  const inner = ways[i]!.points.slice(1, -1);
  if (i === 2) inner.push(...ways[3]!.points.slice(0, -1));
  for (const [a, b] of inner) axis.push([a, 0, b]);
 }
 for (const k of [0, 2]) {
  const start = ends[k],
   end = ends[k + 1];
  const length = (i: number) => Math.hypot(axis[i][0] - axis[i - 1][0], axis[i][2] - axis[i - 1][2]);
  let d = 0;
  for (let i = start + 1; i <= end; i++) d += length(i);
  for (let i = start + 1; i < end; i++) axis[i][1] = axis[i - 1][1] + (length(i) * (axis[end][1] - axis[start][1])) / d;
 }
 // Refine the open floor only. The network still skips all four ways.
 return roads.map(r => (r === ways[1] ? {...r, shelf: 7, grade: [[0, 1439, -5, -5, -5, -5, -5, -5, -3]]} : r));
}

export function seyonFloor(x: number, y: number, z: number) {
 if (!axis.length || x < -2135 || x > -1588 || z < axis[0][2] - step || z > axis.at(-1)![2] + step) return;
 let i = 0;
 while (i < axis.length - 2 && axis[i + 1][2] < z) i++;
 const [a, b, c] = axis[i],
  [, , d] = axis[i + 1],
  m = slope(i);
 const h = b + ((z - c) * (axis[i + 1][1] - b)) / (d - c);
 if (Math.abs(x - a - m * (z - c)) < 5.2 * Math.hypot(1, m) && y >= h - 1 && y < h + 5.65) return h;
}

// Keep both copies of a shared edge at the same height. Shape the
// carriageway outside and the crest immediately behind each opening.
export function seyonBanks(p: Float32Array) {
 if (!axis.length || p[0] > -1580 || p.at(-1)! < -2000 || p[2] > -110) return;
 for (let i = 0; i < p.length; i += 3) {
  const x = p[i],
   z = p[i + 2];
  if (z > -1150 && z < -1085 && Math.abs(x + 1961.4 - (z + 1150) * 0.404) < 9.95) p[i + 1] = 144 - (z + 1150) * 0.0517;
  for (const [j, [a, b, h, s]] of lips.entries()) {
   const d = (z - b) * s;
   if (d < -7 || d > 11 || Math.abs(x - a) > 9.1) continue;
   if (d < 1) p[i + 1] = Math.max(p[i + 1], h + 7.8);
   // Include the vertices outside the painted edges. Their diagonals
   // would otherwise carry the high bank into the flared shoulders.
   else if (j === 0 || j === 3) p[i + 1] = h + d * (j ? -0.05 : 0.05);
  }
 }
}

export function seyonCut(x: number, z: number, w = 1, d = 1) {
 if (!axis.length || x > -1580 || x + w < -2060 || z < -2010 || z > -110) return false;
 return lips.some(([a, b, , s]) => {
  const left = Math.round((a + 2050) / step) * step - 2050 - 3 * step,
   top = Math.min(b, b + s * step);
  return x < left + 6 * step - 0.01 && x + w > left + 0.01 && z < top + step - 0.01 && z + d > top + 0.01;
 });
}

export function seyon(ground: {height: (x: number, z: number) => number}, face: Face) {
 const vertices: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const point = (i: number, u: number, h: number): Point => {
  const [x, y, z] = axis[i];
  const m = (slope(Math.max(0, i - 1)) + slope(Math.min(i, axis.length - 2))) / 2;
  return [x + u * Math.hypot(1, m), y + h, z];
 };
 const stone = new T.Color(0x80817d),
  cap = new T.Color(0x858581),
  road = new T.Color(0x464845);
 const width = 5.3,
  roof = 6.15;
 ends.forEach((i, j) => {
  const [x, z, , s] = lips[j],
   front = z + s * step;
  const rim = (a: number, b: number): Point => [a, ground.height(a, b), b];
  const at = (u: number, h: number): Point => point(i, u, h);
  const mid = Math.round((x + 2050) / step) * step - 2050;
  const lip = (a: number): Point => [a, axis[i][1] + roof + 0.8, z];
  for (let k = -3; k < 3; k++) {
   const a = mid + k * step;
   face(lip(a), lip(a + step), rim(a + step, z), rim(a, z), stone);
   face(rim(a, front), rim(a + step, front), [a + step, axis[i][1] - 0.12, z], [a, axis[i][1] - 0.12, z], road);
  }
  face(at(-width, roof), at(width, roof), lip(mid + 3 * step), lip(mid - 3 * step), cap);
  for (const side of [-1, 1]) {
   const a = mid + side * 3 * step,
    u = side * width;
   const foot: Point = [a, axis[i][1] - 0.12, z];
   face(at(u, -0.14), at(u, roof), lip(a), foot, stone);
   face(foot, lip(a), rim(a, z), rim(a, front), stone);
   if (j === 0 || j === 3) {
    const [jx, jz] = joins[j ? 1 : 0],
     m = j ? 0.2946 : -0.5016;
    const join = (u: number, lift = 0): Point => {
     const v = u / Math.hypot(1, m);
     const p = rim(jx + v, jz - m * v);
     p[1] += 0.115 + lift;
     return p;
    };
    face(join(0), join(side * 3.5), at(u, 0), at(0, 0), road);
    face(join(side * 3.1, 0.02), join(side * 3.26, 0.02), at(side * 3.78, 0.02), at(side * 3.62, 0.02), cap);
    const edge = (v: number, h: number): Point => {
     const p = at(v, h);
     p[2] += s * (j ? 0.35 : 1.1);
     return p;
    };
    face(at(u, 0), at(u, roof), edge(u, roof), edge(u, 0), stone);
    face(edge(u, 0), edge(u, roof), edge(u + side * 0.6, roof + 0.8), edge(u + side * 0.6, 0), cap);
    face(edge(u, roof), edge(0, roof), edge(0, roof + 0.8), edge(u + side * 0.6, roof + 0.8), cap);
    for (const h of [roof, roof + 0.8]) face(at(u, h), at(0, h), edge(0, h), edge(u, h), stone);
    // Interpreted splayed return below the triangular planted cover at
    // the exit. The northern headwall has a recess beside the traffic.
    if (j === 3 && side < 0) {
     const toe: Point = [a, axis[i][1] - 0.32, z + 7];
     const tip: Point = [a, axis[i][1] + 1.1, z + 7];
     face(edge(u, 0), edge(u, roof + 0.8), tip, toe, stone);
     face(lip(a), edge(u, roof + 0.8), tip, tip, cap);
     face(lip(a), foot, toe, tip, stone);
    }
    if (!j && side > 0) {
     const recess = (v: number, h: number): Point => [a - v, axis[i][1] + h, z - 0.03];
     face(recess(0.6, 0), recess(0.6, 5.8), recess(1.8, 5.8), recess(1.8, 0), new T.Color(0x282927));
    }
   }
  }
 });
 for (let i = 1; i < axis.length; i++) {
  const gallery = i === ends[2];
  function strip(u: number, v: number, a: number, b: number, tint: number, light = false) {
   const k = vertices.length / 3,
    c = new T.Color(tint);
   for (const j of [i - 1, i]) {
    vertices.push(...point(j, u, a), ...point(j, v, b));
    const f = light ? 2 : ends.includes(j) ? 0.73 : 0.19;
    for (let n = 0; n < 2; n++) colors.push(c.r * f, c.g * f, c.b * f);
   }
   indices.push(k, k + 2, k + 1, k + 2, k + 3, k + 1);
  }
  strip(-width, width, 0, 0, 0x55585b);
  strip(width, -width, roof, roof, 0x565554);
  strip(-0.075, 0.075, 0.02, 0.02, 0xe4e4d8);
  for (const s of [-1, 1]) {
   const u = s * width;
   strip(3.7 * s - 0.08, 3.7 * s + 0.08, 0.02, 0.02, 0xedece2);
   const top = gallery && s > 0 ? 0.8 : roof;
   strip(u, u, s > 0 ? 0 : top, s > 0 ? top : 0, 0xbab9b1);
   strip(u * 0.975, u * 0.975, s > 0 ? 0 : 0.46, s > 0 ? 0.46 : 0, 0x777874);
   strip(u * 0.975, u, 0.46, 0.46, 0x92928c);
   if (!gallery) strip(u, s * 3.3, 4.7, roof, 0x858482);
   if (!gallery) strip(s * 2.8, s * 2.8 - 0.17, roof - 0.03, roof - 0.03, 0xffdf8b, true);
  }
  if (gallery) {
   const lid = (u: number, h: number) => point(i - 1, u, h);
   face(
    lid(-width, roof + 0.72),
    lid(width, roof + 0.72),
    point(i, width, roof + 0.72),
    point(i, -width, roof + 0.72),
    stone
   );
   face(lid(width, roof), lid(width, roof + 0.72), point(i, width, roof + 0.72), point(i, width, roof), cap);
   for (let j = 1; j < 10; j++) {
    const beam = (u: number, d: number, h: number): Point => {
     const a = point(i - 1, u, h),
      b = point(i, u, h);
     return a.map((v, k) => v + (b[k] - v) * (j / 10 + d)) as Point;
    };
    face(beam(-width, 0, roof), beam(width, 0, roof), beam(width, 0, roof - 0.34), beam(-width, 0, roof - 0.34), stone);
    face(
     beam(-width, 0, roof - 0.34),
     beam(width, 0, roof - 0.34),
     beam(width, 0.013, roof - 0.34),
     beam(-width, 0.013, roof - 0.34),
     cap
    );
   }
  }
 }
 return tunnelMesh('Gorges du Seyon', vertices, colors, indices);
}

export const passage: Passage = {
 floor: [39, seyonFloor],
 approach: [6, seyonApproach],
 bank: [
  2,
  (cut, points) => {
   if (cut.open) seyonBanks(points);
  }
 ],
 draw: [31, seyon, 900],
 details: {channel: seyonCut}
};
