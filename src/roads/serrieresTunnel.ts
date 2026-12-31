import type {Passage} from './passages';
import type {RoadCut} from './rail';
import * as T from 'three';
import {tunnelMesh} from './tunnelMesh.ts';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;
const step = 20 / 7;
// Vertical cuts on the refined street grid. Each pair shares a headwall,
// with separate returns to the OSM endpoints (© OpenStreetMap contributors).
const ends = [
 {x: -2870 - step, s: -1, n: 1250 + step, rows: 10, y: 1.15, z: [1258.3, 1272.74], slope: [-0.44, -0.36]},
 // Common pavement between the two swissTLM3D axes (431.447 and 431.417 m LN02).
 {x: -1850 - 3 * step, s: 1, n: 1010, rows: 8, y: 2.43, z: [1014.91, 1025.44], slope: [0.17, 0.16]}
];
const half = 4.55,
 clear = 5.05;

// Preserve the sloping cap under the paths. The survey mixes the road
// into the roof at the lip and the high slip road into the west approach.
export function gradeSerrieres(p: Float32Array) {
 for (let i = 0; i < p.length; i += 3) {
  const x = p[i],
   z = p[i + 2];
  for (const e of ends) {
   const d = (x - e.x) * e.s;
   if (d < -43 || d > 39 || (e.s > 0 && z < 1010)) continue;
   const a = Math.min(...e.z.map((c, j) => Math.abs(z - c - (x - e.x) * e.slope[j])));
   if (d < 0.01) {
    if (a < 6.5 || (Math.abs(d) < 0.01 && z >= e.n && z < e.n + step * e.rows + 0.01))
     p[i + 1] = Math.max(p[i + 1], e.s > 0 && d > -0.01 ? 11.65 - (z - e.n) / 20 : e.y + clear + 0.55);
   } else if (e.s > 0) {
    // Keep both east joins level for two grid intervals. Cut the bank
    // mixed into the approach until the original road takes over.
    if (a < 6.5 && (z > e.n || d < 6 || a < 5.4)) {
     const bed = e.y - 0.115;
     p[i + 1] = d < 6 ? bed : Math.min(p[i + 1], bed + (d - 2 * step) * 0.045);
    }
   } else if (a < 5.4 || (d < 4 && z > e.n + 1 && z < e.n + step * e.rows - 1)) {
    const f = Math.min(1, (d - step) / 36);
    p[i + 1] = (1 - f) * (e.y - 0.115) + f * p[i + 1];
   }
  }
 }
}

// A merged rectangle must never span a cut.
export function serrieresCut(x: number, z: number, w = 1, h = 1) {
 return (
  z > 980 &&
  z < 1290 &&
  ends.some(e => {
   const a = Math.min(e.x, e.x + e.s * step);
   return x < a + step - 0.01 && x + step * w > a + 0.01 && z < e.n + step * e.rows - 0.01 && z + step * h > e.n + 0.01;
  })
 );
}

const joins = [139020383, 487823259, 1343526364, 139016175];
function join(i: number) {
 const e = ends[i >> 1],
  j = i % 2;
 return [e.x + 5 * e.s, e.z[j] + 5 * e.s * e.slope[j]];
}
export function serrieresApproach(r: Geography['roads'][number]) {
 const i = joins.indexOf(r.id!);
 if (i < 0) return r;
 const points = r.points.slice();
 points[i === 0 || i === 3 ? 0 : points.length - 1] = join(i);
 return {...r, points};
}

// The canton's longitudinal section shows a summit between low points
// at both portals. Approximate its height and the covered approach grades.
const toe = ends[1].x - 56;
const level = (x: number) => {
 const d = ends[1].x - x;
 if (x > toe) return ends[1].y - Math.max(0, d) * 0.0425;
 const t = Math.max(0, (d - 135) / (ends[1].x - ends[0].x - 135));
 return 0.05 + 1.1 * t + 5.7 * Math.sin(Math.PI * t) ** 2;
};
let axes: number[][][] = [];
export function serrieresFloor(x: number, y: number, z: number) {
 if (x < ends[0].x - 5 || x > ends[1].x + 5 || z < 930 || z > 1285) return;
 const h = level(x);
 if (y < h - 1 || y >= h + clear) return;
 for (const axis of axes) {
  if (axis.length < 2) continue;
  let i = 1;
  while (i < axis.length - 1 && axis[i][0] < x) i++;
  const [a, b] = axis[i - 1],
   [c, d] = axis[i];
  const t = (x - a) / (c - a);
  if (Math.abs(z - b - t * (d - b)) < half) {
   // Outside the east lip the camera returns to the terrain under the asphalt.
   if (x > ends[1].x) return h - ((x - ends[1].x) * 0.115) / 5;
   return level(a) + t * (level(c) - level(a));
  }
 }
}

// swissALTI3D falls 7 to 9 m from the paths 1125456843 and 464078814 to the
// road and the tracks, and SWISSIMAGE shows one concrete wall with a pale
// coping along that edge. The ground grid is too coarse for that step. Draw
// the wall from the Quai Jeanrenaud portal, over both A5 openings, to the bank
// over the harbour passage, with level grass from the path to its top.
export function serrieresWall(ground: Pick<CameraGround, 'height'>, face: Face) {
 const tints = [0x8a9a76, 0xadaea6, 0x80807c].map(c => new T.Color(c));
 // Metres west of the steps along the path, and north-east of it.
 const at = (s: number, o: number) => [-1846.97 - 0.6908 * s + 0.7235 * o, 1049.35 - 0.7235 * s - 0.6908 * o];
 // The edge of the grass, just under the ground so that no gap shows below
 // it, then both edges of the coping and the foot.
 const row = ([a, b]: number[], [c, d]: number[], [x, z]: number[] = [a, b]): Point[] => {
  const f = 1 - 0.3 / Math.hypot(c - a, d - b),
   y = ground.height(x, z);
  return [
   [a, y - 0.06, b],
   [a + f * (c - a), y + 0.18, b + f * (d - b)],
   [c, y + 0.18, d],
   [c, 1.5, d]
  ];
 };
 const beside = (s: number, outer = at(s, 5.6)) => row(at(s, 1.2), outer, at(s, 0));
 // From the Quai Jeanrenaud, along the crest over the A5, then beside the path.
 const rows = [
  row([-1851, 1006.4], [-1849.7, 1007.48]),
  row([-1853, 1007.1], [-1853, 1010.04]),
  row([-1855.8, 1007.1], [-1855.8, 1010.04]),
  row([-1859.6, 1008.9], [-1858.52, 1010.04]),
  beside(19.8, [-1858.52, 1032.8]),
  ...[17.8, 12.1, 4].map(s => beside(s))
 ];
 // Wound to face outwards: contact shading only sees the front.
 for (let i = 1; i < rows.length; i++)
  for (let k = 0; k < 3; k++) {
   const [a, b, c, d] = [rows[i][k], rows[i][k + 1], rows[i - 1][k + 1], rows[i - 1][k]];
   // The lintels of the openings carry the wall.
   const foot = ([x, y, z]: Point): Point => [x, i === 4 && k > 1 ? ends[1].y + clear + 0.4 : y, z];
   face(a, foot(b), foot(c), d, tints[k]);
  }
 // A return into the bank before the steps, down to just above the concrete
 // of the harbour passage (7.65 m) that runs below it.
 const [grass, , top] = rows[rows.length - 1];
 face(grass, [grass[0], 8.8, grass[2]], [top[0], 7, top[2]], top, tints[2]);
}

export function serrieresTunnel(g: Pick<Geography, 'roads'>, ground: Pick<CameraGround, 'height'>, face: Face) {
 const concrete = new T.Color(0x80807c),
  trim = new T.Color(0x858582),
  bank = new T.Color(0x687351);
 const asphalt = new T.Color(0x595c59);
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 axes = [139016170, 139016176].map((id, j) => {
  const axis = g.roads.find(r => r.id === id)?.points.slice(1, -1) ?? [];
  if (!axis.length) return [];
  if (!j) axis.reverse();
  for (const [k, e] of ends.entries()) {
   const x = e.x,
    z = e.z[j],
    b = e.n + e.rows * step;
   const at = (u: number, h: number, d = 0): Point => [x + d * e.s, e.y + h, z + u + d * e.s * e.slope[j]];
   const rim = (v: number, d = 0): Point => {
    const a = x + d * e.s;
    return [a, ground.height(a, v), v];
   };
   const top = clear + 0.46;
   const lip = (v: number): Point => [x, e.y + top, v];
   if (!j)
    for (let i = 0; i < e.rows; i++) {
     const a = e.n + i * step,
      c = a + step;
     if (!k) face(lip(a), lip(c), rim(c), rim(a), bank);
     // Keep the diagonal on the low side of the steep slip-road bank.
     // A diagonal from the high corner would cross the northern lane.
     face(rim(c, step), [x, e.y - 0.12, c], [x, e.y - 0.12, a], rim(a, step), bank);
    }
   // Rectangular covered cuts. The north return at Auvernier projects
   // farther than the south. The two eastern brows nearly coincide.
   const brow = k ? (j ? [0.2, 0.41, 1.7] : [2.3, 0.98, 0.2]) : j ? [0.45, 0.1, 0.9] : [6, 3.87, 0.85];
   for (let i = 0; i < 2; i++) {
    const u = (i - 1) * half,
     v = i * half,
     a = brow[i],
     b = brow[i + 1];
    face(at(u, clear, a), at(v, clear, b), at(v, top, b), at(u, top, a), trim);
    for (const h of [clear, top]) face(at(u, h), at(v, h), at(v, h, b), at(u, h, a), concrete);
   }
   const [a, c] = join(2 * k + j);
   const road = g.roads.find(r => r.id === joins[2 * k + j])!.points;
   const [l, m] = k === j ? road[1] : road.at(-2)!;
   const end = (s: number): Point => {
    const slope = (m - c) / (l - a),
     u = (s * 3.5) / Math.hypot(1, slope);
    const x = a - slope * u,
     z = c + u;
    return [x, ground.height(x, z) + 0.115, z];
   };
   for (const s of [-1, 1]) {
    const u = s * half,
     outside = j ? s > 0 : s < 0,
     d = brow[s + 1];
    const v = outside ? (j ? b : e.n) : (e.z[0] + e.z[1]) / 2;
    face(at(u, 0), at(u, top), lip(v), [x, e.y - 0.12, v], concrete);
    // Close the haunch between the box and the narrower vault ceiling.
    face(at(u, 4), at(u, clear), at(s * 2.8, clear), at(u, 4), concrete);
    if (outside) face([x, e.y - 0.12, v], lip(v), rim(v), rim(v, step), bank);
    face(at(u, 0), at(u, top), at(u, top, d), at(u, 0, d), concrete);
    face(at(u, top), at(u + s * 0.35, top), at(u + s * 0.35, top, d), at(u, top, d), trim);
    face(at(u + s * 0.35, 0), at(u + s * 0.35, top), at(u + s * 0.35, top, d), at(u + s * 0.35, 0, d), concrete);
    face(at(u, 0, d), at(u, top, d), at(u + s * 0.35, top, d), at(u + s * 0.35, 0, d), trim);
    face(at(0, 0), at(u, 0), end(s), end(0), asphalt);
   }
   const p = [x, z];
   if (k) axis.push(p);
   else axis.unshift(p);
  }
  // Insert the toe on the existing OSM segment so the drawn deck reaches
  // the low point before the two roads overlap across the full vault.
  const i = axis.findIndex(p => p[0] > toe);
  const [a, b] = axis[i - 1],
   [c, d] = axis[i];
  axis.splice(i, 0, [toe, b + ((toe - a) * (d - b)) / (c - a)]);
  return axis;
 });
 for (const axis of axes)
  for (let i = 1; i < axis.length; i++) {
   function strip(u: number, v: number, a: number, b: number, tint: number, lit = false) {
    const base = positions.length / 3,
     color = new T.Color(tint);
    for (const n of [i - 1, i]) {
     const [x, z] = axis[n],
      h = level(x);
     const cover = Math.min(x - ends[0].x, ends[1].x - x);
     const rise = Math.min(1, cover / 150);
     positions.push(x, h + a + (a > 5 ? rise : 0), z + u, x, h + b + (b > 5 ? rise : 0), z + v);
     const f = lit ? 1.8 : 0.12 + 0.26 * Math.exp(-cover / 12);
     for (let n = 0; n < 2; n++) colors.push(color.r * f, color.g * f, color.b * f);
    }
    indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
   }
   strip(-half, half, 0, 0, 0x59595a);
   // Four metre dashes on the two-lane roadway.
   const [x, z] = axis[i - 1],
    [a, b] = axis[i];
   const length = Math.hypot(a - x, b - z);
   for (let d = 4; d + 4 < length; d += 14) {
    const base = positions.length / 3;
    for (const t of [d / length, (d + 4) / length])
     for (const u of [-0.07, 0.07]) {
      positions.push(x + (a - x) * t, level(x) + (level(a) - level(x)) * t + 0.02, z + (b - z) * t + u);
      colors.push(0.32, 0.31, 0.28);
     }
    indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
   }
   strip(2.8, -2.8, clear, clear, 0x565655);
   for (const s of [-1, 1]) {
    strip(s * half, s * half, s > 0 ? 0 : 4, s > 0 ? 4 : 0, 0xeeeae4);
    strip(s > 0 ? half : -2.8, s > 0 ? 2.8 : -half, s > 0 ? 4 : clear, s > 0 ? clear : 4, 0x888783);
    strip(s * 3.7 - 0.075, s * 3.7 + 0.075, 0.018, 0.018, 0xfffbea);
   }
   strip(-2.5, -2.66, clear - 0.03, clear - 0.03, 0xffebcf, true);
  }
 return tunnelMesh('Tunnel de Serrières', positions, colors, indices);
}

const inPatch = ({open, minZ, minX}: RoadCut) => open && minZ >= 990 && minZ <= 1290 && minX < -1850;

export const passage: Passage = {
 floor: [37, serrieresFloor],
 approach: [7, serrieresApproach],
 portal: [6, inPatch, serrieresCut],
 bank: [
  1,
  (cut, points) => {
   if (inPatch(cut)) gradeSerrieres(points);
  }
 ],
 draw: [30, (ground, face, g) => serrieresTunnel(g, ground, face), 600],
 structure: [7, ({ground, face}) => serrieresWall(ground, face)]
};
