import type {Passage} from './passages';
import * as T from 'three';
import {tunnelMesh} from './tunnelMesh.ts';
import type {Geography, TerrainGrid} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// OSM 35431617 (© OpenStreetMap contributors). Cut across the slope
// on grid lines, skew to the lane, so both roads above keep their edges.
// x of crest, approach direction, north edge, approximate approach level
const mouths = [
 [-674, -1, -98, 31],
 [-598, 1, -126, 32.32]
];
const axis = [
 [-674, -88.92],
 [-664.7, -90.59],
 [-653.76, -93.22],
 [-642.98, -95.98],
 [-632.33, -99.21],
 [-621.29, -103.82],
 [-608.55, -110.52],
 [-600.06, -115.95],
 [-598, -117.91]
];
const joins = [
 [-680, -87.78],
 [-592, -123.69]
];
const slope = (i: number) => {
 const [x, z] = axis[i],
  [a, b] = axis[i + 1];
 return (b - z) / (a - x);
};
const distance = [0];
for (let i = 1; i < axis.length; i++)
 distance.push(distance[i - 1] + Math.hypot(axis[i][0] - axis[i - 1][0], axis[i][1] - axis[i - 1][1]));
const level = (d: number) => mouths[0][3] + 0.115 + ((mouths[1][3] - mouths[0][3]) * d) / distance.at(-1)!;

// Replace only the two end strips. The surface network would otherwise
// climb the very same cells that carry the crossing streets.
export function cocoApproach(road: Geography['roads'][number]) {
 const p = road.points;
 if (road.id === 684786141) return {...road, points: [...p.slice(0, -1), joins[0]]};
 if (road.id === 35431619) return {...road, points: [joins[1], ...p.slice(2)]};
 return road;
}

export function cocoCut(x: number, z: number) {
 return z >= -126 && z < -82 && mouths.some(([a, s, n]) => x === Math.min(a, a + 4 * s) && z >= n && z < n + 16);
}

export function gradeCoco(t: TerrainGrid) {
 if (t.width !== 4 * (t.columns - 1) || t.depth !== 4 * (t.rows - 1)) return;
 for (const [x, s, n, h] of mouths) {
  for (let z = n; z <= n + 16; z += 4) {
   const i = ((z - t.minZ) / 4) * t.columns + (x - t.minX) / 4;
   // At Écluse the 4 m samples mix in the cutting even one row
   // behind the lip. Continue the upper carriageway's crossfall.
   if (s > 0) t.heights[i - s] = Math.max(t.heights[i - s], t.heights[i - 2 * s] - 0.2);
   // Approximate the crest from the unbroken row just behind the lip.
   t.heights[i] = Math.max(t.heights[i], t.heights[i - s] - 0.15);
   if (z > n && z < n + 16) t.heights[i + s] = 429 + h;
  }
 }
}

export function cocoFloor(x: number, y: number, z: number) {
 if (x < -678 || x > -594 || z < -128 || z > -82) return;
 let i = 0;
 while (i < axis.length - 2 && axis[i + 1][0] < x) i++;
 const [a, b] = axis[i],
  m = slope(i),
  k = Math.hypot(1, m);
 const h = level(distance[i] + (x - a) * k);
 if (Math.abs(z - b - (x - a) * m) < 3.42 * k && y >= h - 1 && y < h + 4.65) return h;
}

export function champCoco(ground: CameraGround, face: Face) {
 const stone = new T.Color(0x797974),
  cap = new T.Color(0x83837f),
  grass = new T.Color(0x4d5d3b),
  asphalt = new T.Color(0x626563),
  paint = new T.Color(0xd8d6c6);
 const point = (i: number, u: number, h: number): Point => {
  const [x, z] = axis[i];
  const m = i === 0 ? slope(0) : i === axis.length - 1 ? slope(i - 1) : (slope(i - 1) + slope(i)) / 2;
  return [x, level(distance[i]) + h, z + u * Math.hypot(1, m)];
 };
 // Approximate single-lane concrete box with a narrow raised margin.
 const width = 3.5,
  height = 4.75;
 mouths.forEach(([x, s, n, h], end) => {
  const i = end ? axis.length - 1 : 0;
  const at = (u: number, y: number) => point(i, u, y);
  const rim = (a: number, b: number): Point => [a, ground.height(a, b), b];
  const front = x + 4 * s;
  const [jx, jz] = joins[end];
  const m = end ? (-127.2 - jz) / (-588.43 - jx) : (-87.17 - jz) / (-683.21 - jx);
  const join = (u: number, lift = 0): Point => {
   const v = u / Math.hypot(1, m),
    a = jx - m * v,
    b = jz + v;
   return [a, ground.height(a, b) + 0.115 + lift, b];
  };
  // Fan the cut back to every original grid edge, including the corners.
  const lip = (b: number): Point => [x, h + height + 0.6, b];
  for (let b = n; b < n + 16; b += 4) {
   face(lip(b), lip(b + 4), rim(x, b + 4), rim(x, b), stone);
   face(rim(x, b), rim(x, b + 4), [x, ground.height(x, b + 4) + 0.32, b + 4], [x, ground.height(x, b) + 0.32, b], cap);
  }
  face(at(-width, height), at(width, height), lip(n + 16), lip(n), cap);
  // Project the western lintel beneath the loop. The skew eastern
  // opening sits almost flush under the Rue de l'Écluse pavement.
  const edge = (u: number, y: number): Point => {
   const p = at(u, y);
   p[0] += s * (end ? 0.18 : 0.62);
   return p;
  };
  const top = height + 0.39;
  face(edge(-width, height), edge(width, height), edge(width, top), edge(-width, top), cap);
  for (const y of [height, top]) face(at(-width, y), at(width, y), edge(width, y), edge(-width, y), stone);
  for (const side of [-1, 1]) {
   const b = side < 0 ? n : n + 16,
    u = side * width;
   const foot: Point = [x, h, b];
   face(at(u, height), at(u, top), edge(u, top), edge(u, height), stone);
   face(at(u, 0), at(u, 0.16), at(side * 2.65, 0.16), at(side * 2.65, 0), cap);
   face(at(u, 0), at(u, height), lip(b), foot, stone);
   face(foot, lip(b), rim(x, b), rim(front, b), grass);
   face(foot, at(u, 0), rim(front, b), rim(front, b), grass);
   face(at(u, 0), rim(front, b), rim(front, b - side * 4), at(u, 0), grass);
   face(at(u, 0), rim(front, b - side * 4), rim(front, n + 8), at(0, -0.08), grass);
   face(join(0), join(side * 2.1), at(side * 2.65, 0), at(0, 0), asphalt);
   face(join(side * 1.77, 0.023), join(side * 1.91, 0.023), at(side * 2.12, 0.018), at(side * 1.98, 0.018), paint);
  }
 });
 const vertices: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 for (let i = 1; i < axis.length; i++) {
  function strip(u: number, v: number, a: number, b: number, tint: number, light = false) {
   const k = vertices.length / 3,
    c = new T.Color(tint);
   for (const j of [i - 1, i]) {
    vertices.push(...point(j, u, a), ...point(j, v, b));
    const f = light ? 2 : 0.18 + 0.5 * Math.exp(-Math.min(distance[j], distance.at(-1)! - distance[j]) / 7);
    for (let n = 0; n < 2; n++) colors.push(c.r * f, c.g * f, c.b * f);
   }
   indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  strip(-2.65, 2.65, 0, 0, 0x636568);
  strip(width, -width, height, height, 0x56554f);
  for (const s of [-1, 1]) {
   const u = 2.65 * s,
    v = width * s;
   // Wind both sides inward for the desktop occlusion pass.
   strip(u, u, s > 0 ? 0 : 0.16, s > 0 ? 0.16 : 0, 0xbab4aa);
   strip(Math.min(u, v), Math.max(u, v), 0.16, 0.16, 0x938e85);
   strip(v, v, s > 0 ? 0.16 : height, s > 0 ? height : 0.16, 0xbebbb2);
   strip(2.05 * s - 0.07, 2.05 * s + 0.07, 0.018, 0.018, 0xf2edda);
  }
  strip(-2.67, -2.8, height - 0.04, height - 0.04, 0xffedbf, true);
 }
 return tunnelMesh('Champ-Coco', vertices, colors, indices);
}

export const passage: Passage = {
 floor: [1, cocoFloor],
 approach: [13, cocoApproach],
 grade: [0, gradeCoco],
 cut: [4, 'core', cocoCut],
 surface: [1, [35431614]],
 structure: [4, ({group, ground, face}) => group.add(champCoco(ground, face))]
};
