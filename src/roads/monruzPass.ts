import type {Passage} from './passages';
import * as T from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {monruzApproach} from './monruz.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type Road = Geography['roads'][number];
type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// Both short ribbons are part of the trench. Leave the merge and the
// facing #105 approach in place, including its trimmed section plane.
export function passRibbon(r: Road) {
 return r.id === 1311531851 || r.id === 1343526357;
}

// © OpenStreetMap contributors. Service way 47279613 runs across the lid. Swiss height samples
// 435.0–435.3 LN02. Keep its pavement supports out of the bore.
export function passDeck(x: number, z: number) {
 if (x < 2381 || x > 2411) return;
 const a = x - 2397.37,
  b = z + 1398.075;
 const length = Math.hypot(11.72, 7.25),
  across = (7.25 * a + 11.72 * b) / length;
 if (Math.abs(11.72 * a - 7.25 * b) > (length * length) / 2 + 0.001 || across > 10.125 || across < -17.25) return;
 // Descend to the 5.63 m surveyed rim at the north junction.
 return 6.15 + Math.min(0, across + 10.125) * (0.52 / 7.125);
}

type Row = {x: number; z: number; nx: number; nz: number; h: number; w: number};
const rows: Row[] = [];
let opening = '';
export const passOpening = () => opening;
export function passFloor(x: number, y: number, z: number) {
 if (x < 2364 || x > 2420 || z < -1415 || z > -1374) return;
 for (let i = 1; i < rows.length; i++) {
  const a = rows[i - 1],
   b = rows[i];
  const u = (x - a.x) * a.nz - (z - a.z) * a.nx,
   v = (b.x - x) * b.nz - (b.z - z) * b.nx;
  if (u < 0 || v < 0) continue;
  const t = u / (u + v),
   h = a.h + t * (b.h - a.h);
  if (
   y >= h - 1 &&
   y < h + 4.85 &&
   Math.hypot(x - a.x - t * (b.x - a.x), z - a.z - t * (b.z - a.z)) <= a.w + t * (b.w - a.w)
  )
   return h;
 }
}

export function monruzPass(g: Geography, ground: CameraGround, face: Face) {
 const road = (id: number) => monruzApproach(g.roads.find(r => r.id === id)!).points;
 const [east, west] = road(1311531852);
 const section = ([x, z]: number[], [u, v]: number[], [p, q]: number[], h?: number) => {
  const l = Math.hypot(p - u, q - v);
  return {x, z, nx: (v - q) / l, nz: (p - u) / l, h: h ?? ground.height(x, z) + 0.115, w: h === undefined ? 3.5 : 4.5};
 };
 const [lip, join] = road(1311531851),
  merge = road(37300251);
 // Inferred profile between open samples at 428.7 and 428.1 m.
 const a = section(west, west, east, -0.55),
  b = section(east, west, east, -0.78);
 rows.splice(0, rows.length, section(join, join, lip), a, b, section(merge.at(-1)!, merge.at(-1)!, merge.at(-2)!));
 const pos: number[] = [],
  rgb: number[] = [],
  idx: number[] = [];
 const inside: Face = (p, q, r, s, c) => {
  const j = pos.length / 3;
  for (const v of [p, q, r, s]) {
   pos.push(...v);
   rgb.push(...c.toArray());
  }
  idx.push(j, j + 1, j + 2, j, j + 2, j + 3);
 };
 const wall = new T.Color(0x7d817e),
  rim = new T.Color(0x82908d),
  paint = new T.Color(0xdbd9cb);
 const at = (r: Row, s: number, h: number): Point => [r.x + r.nx * r.w * s, h, r.z + r.nz * r.w * s];
 const top = (r: Row, s: number) => at(r, s, 6.15);
 const bed = (r: Row, s: number, h = 0) => {
  const p = at(r, s, r.h + h);
  if (r.w === 3.5 && s) {
   const [x, , z] = at(r, Math.sign(s), 0);
   p[1] += Math.abs(s) * (ground.height(x, z) + 0.115 - r.h);
  }
  return p;
 };
 opening = 'if(metres.x>2364.&&metres.x<2420.&&metres.y< -1374.){';
 for (let i = 1; i < rows.length; i++) {
  const l = rows[i - 1],
   r = rows[i],
   covered = i === 2,
   draw = covered ? inside : face;
  const corners = [bed(l, -1), bed(r, -1), bed(r, 1), bed(l, 1)];
  opening +=
   'if(' +
   corners
    .map(([x, , z], j) => {
     const [u, , v] = corners[(j + 1) % 4];
     return `dot(metres-vec2(${x.toFixed(5)},${z.toFixed(5)}),vec2(${(z - v).toFixed(6)},${(u - x).toFixed(6)}))>=0.`;
    })
    .join('&&') +
   ')discard;';
  for (const s of [-1, 1]) {
   draw(bed(l, 0), bed(r, 0), bed(r, s), bed(l, s), new T.Color(covered ? 0x383937 : 0x595b58));
   draw(bed(l, s), bed(r, s), bed(r, s, 0.85), bed(l, s, 0.85), rim);
   const high = (p: Row) => (covered ? bed(p, s, 4.85) : top(p, s));
   draw(bed(l, s, 0.85), bed(r, s, 0.85), high(r), high(l), covered ? new T.Color(0x484943) : wall);
   draw(bed(l, s * 0.88, 0.025), bed(r, s * 0.88, 0.025), bed(r, s * 0.91, 0.025), bed(l, s * 0.91, 0.025), paint);
   if (!covered) {
    face(top(l, s), top(r, s), top(r, s * 1.1), top(l, s * 1.1), rim);
    face(top(l, s * 1.1), top(r, s * 1.1), at(r, s * 1.1, -1), at(l, s * 1.1, -1), wall);
   }
  }
  // Broken lane divider and transverse beams are interpreted from
  // the westbound photo sequence, not surveyed spacing.
  for (const t of covered ? [0.5] : [0.25, 0.75]) {
   const mid = (s: number, u: number, h: number): Point => {
    const p = at(l, s, l.h + h),
     q = at(r, s, r.h + h);
    return [p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1]), p[2] + u * (q[2] - p[2])];
   };
   const d = 1.4 / Math.hypot(l.x - r.x, l.z - r.z);
   draw(
    mid(-0.017, t - d, 0.025),
    mid(0.017, t - d, 0.025),
    mid(0.017, t + d, 0.025),
    mid(-0.017, t + d, 0.025),
    paint
   );
   if (!covered && (i === 1 || t < 0.5)) {
    const u = t + d * 0.55;
    face(mid(-1, t, 4.85), mid(1, t, 4.85), mid(1, u, 4.85), mid(-1, u, 4.85), wall);
    for (const k of [t, u]) face(mid(-1, k, 4.85), mid(1, k, 4.85), mid(1, k, 5.55), mid(-1, k, 5.55), rim);
    face(mid(-1, t, 5.55), mid(1, t, 5.55), mid(1, u, 5.55), mid(-1, u, 5.55), wall);
   }
  }
  if (covered) {
   inside(bed(a, -1, 4.85), bed(a, 1, 4.85), bed(b, 1, 4.85), bed(b, -1, 4.85), new T.Color(0x272826));
   inside(bed(a, 0.7, 4.8), bed(a, 0.74, 4.8), bed(b, 0.74, 4.8), bed(b, 0.7, 4.8), new T.Color(0xffdc9b));
  }
 }
 opening += '}';
 // Approximate concrete lintels and parapets. Extend the deck into
 // both banks to support the existing road over the coarse grid.
 face(top(a, -2.25), top(a, 2.25), top(b, 2.25), top(b, -2.25), wall);
 const bank = (r: Row, h = 5.63) => at(r, -17.25 / 4.5, h);
 face(top(a, -2.25), top(b, -2.25), bank(b), bank(a), wall);
 face(bank(a), bank(b), bank(b, -1), bank(a, -1), wall);
 face(top(a, 2.25), top(b, 2.25), at(b, 2.25, -1), at(a, 2.25, -1), wall);
 for (const r of [a, b]) {
  face(top(r, -2.25), bank(r), bank(r, -1), at(r, -2.25, -1), wall);
  face(bed(r, -1, 4.85), bed(r, 1, 4.85), top(r, 1), top(r, -1), wall);
  face(top(r, -1), top(r, 1), at(r, 1, 6.65), at(r, -1, 6.65), rim);
  for (const s of [-1, 1]) face(top(r, s), top(r, s * 2.25), at(r, s * 2.25, -1), at(r, s, -1), wall);
 }
 return tunnelMesh('A5 · Monruz passage', pos, rgb, idx);
}

export const passage: Passage = {
 floor: [4, passFloor],
 deck: [3, passDeck],
 opening: [7, passOpening],
 draw: [3, (ground, face, g) => monruzPass(g, ground, face), 350],
 details: {ribbon: passRibbon}
};
