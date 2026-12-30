import type {Passage} from './passages';
import {Color} from 'three';
import type {Geography, TerrainGrid} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {a5Floor, a5Lining, a5Path, clearance, ouestJunctions} from './tunnelOuest.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, 24468548, 35431625 and 1187064860.
// Snap to the nearest 4 m swissALTI3D columns. Approximate deck levels
// include the network lift. The last two numbers are the surface join.
const mouths = [
 [-842, -10.94, 27.45, -14, -836, -14.4],
 [-758, -116.25, 31.55, -114, -764, -113.1],
 [-702, -109.09, 31.22, -106, -706.87, -106.22]
];

export function rampApproach(road: Geography['roads'][number]) {
 const i = [35431622, 35431626].indexOf(road.id!);
 if (i < 0) return road;
 return {...road, points: [mouths[i].slice(4), ...road.points.slice(1)]};
}

export function rampCut(x: number, z: number) {
 return x >= -842 && x <= -706 && mouths.some(([a, , , c], i) => x === a - (i ? 4 : 0) && z >= c - 8 && z < c + 8);
}

export function gradeRamps(t: TerrainGrid) {
 mouths.forEach(([x, , h, c], i) => {
  const s = i ? -1 : 1;
  for (let z = c - 8; z <= c + 8; z += 4) {
   const j = ((z - t.minZ) / 4) * t.columns + (x - t.minX) / 4;
   t.heights[j] = Math.max(t.heights[j], t.heights[j - s] - 0.15, 429 + h + clearance + 0.48);
   if (Math.abs(z - c) < 8) t.heights[j + s] = 429 + h - 0.115;
  }
 });
}

const width = 3.5;
const ramps = mouths.map(([x, z, h, , jx, jz], i) => {
 const side = i === 1 ? -1 : 1;
 const fork = ouestJunctions[i];
 const near = i ? fork[0] : fork[2];
 const path = a5Path([
  [jx, jz, h],
  [x, z, h]
 ]);
 // Sections face east even where the surface approach is on the east.
 const skew = Math.hypot(1, (z - jz) / (x - jx));
 const portal = (u = 0, lift = 0): Point => [x, h + lift, z + u * skew];
 const end = (u = 0, lift = 0) => near(side * (5 + width) + u, lift);
 const bore = i ? [portal, end] : [end, portal];
 // Inferred taper. The inner edge is exactly the trunk's open wall.
 const span = i ? [7, 0] : [0, 4.6, 7];
 const edge = (lift: number) => fork.map(f => f(side * 5, lift));
 const outer = (lift: number) => fork.map((f, j) => f(side * (5 + span[j]), lift));
 const a = edge(0),
  b = outer(0);
 const triangles = [];
 for (let j = 1; j < a.length; j++) triangles.push([a[j - 1], b[j - 1], b[j]], [a[j - 1], b[j], a[j]]);
 const [start, finish] = bore;
 triangles.push([start(-width), start(width), finish(width)], [start(-width), finish(width), finish(-width)]);
 return {approach: path, bore, portal, triangles, edge, outer};
});

export function rampFloor(x: number, y: number, z: number) {
 if (x < -901 || x > -615 || z < -173 || z > 33 || y > 37) return;
 // Use the same diagonal as the pavement on the skew, sloping panels.
 const cross = (p: Point, q: Point) => (q[0] - p[0]) * (z - p[2]) - (q[2] - p[2]) * (x - p[0]);
 for (const {approach, triangles} of ramps) {
  for (const [p, q, r] of triangles) {
   const a = cross(q, r),
    b = cross(r, p),
    c = cross(p, q);
   if (Math.abs(a + b + c) < 1e-6 || (Math.min(a, b, c) < -1e-6 && Math.max(a, b, c) > 1e-6)) continue;
   const h = (a * p[1] + b * q[1] + c * r[1]) / (a + b + c);
   if (y >= h - 1 && y < h + clearance) return h;
  }
  const level = a5Floor(approach, x, y, z, width);
  if (level !== undefined) return level;
 }
}

export function champCocoRamps(ground: CameraGround, face: Face) {
 const lining = a5Lining('Champ-Coco A5');
 const stone = new Color(0x938f88),
  cap = new Color(0xb6b4ab),
  asphalt = new Color(0x626563),
  paint = new Color(0xd8d6c6);
 ramps.forEach(({bore, portal, edge, outer}, i) => {
  // Opposite diagonals on this skew grade would pinch the clear height.
  // Split the edge markings at the same diagonal as the deck.
  const [start, finish] = bore;
  for (const lift of [0, clearance]) {
   const p = start(-width, lift),
    q = finish(width, lift);
   if (lift) lining.panel(p, finish(-width, lift), q, start(width, lift), 0x242426);
   else lining.panel(p, start(width), q, finish(-width), 0x343538);
   const at = lift ? 4.8 : 0.02;
   const diagonal = (u: number): Point => {
    const t = (u + width) / (2 * width);
    return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]) + at - lift, p[2] + t * (q[2] - p[2])];
   };
   for (const u of [-2.5, 2.5]) {
    const l = u - 0.07,
     r = u + 0.07,
     tint = lift ? 0xffe2a6 : 0xb4b29e;
    lining.panel(start(l, at), start(r, at), diagonal(r), diagonal(l), tint);
    lining.panel(diagonal(l), diagonal(r), finish(r, at), finish(l, at), tint);
   }
  }
  for (const u of [-width, width])
   lining.panel(start(u), finish(u), finish(u, clearance), start(u, clearance), 0x666461);
  const a = edge(0),
   b = outer(0),
   c = edge(clearance),
   d = outer(clearance);
  for (let j = 1; j < a.length; j++) {
   lining.panel(a[j - 1], b[j - 1], b[j], a[j], 0x343538);
   lining.panel(c[j - 1], c[j], d[j], d[j - 1], 0x242426);
   lining.panel(b[j - 1], d[j - 1], d[j], b[j], 0x666461);
  }
  const [x, z, h, centre, jx, jz] = mouths[i],
   s = i ? -1 : 1;
  const rim = (u: number, v: number, lift = 0): Point => [u, ground.height(u, v) + lift, v];
  const front = x + 4 * s;
  const lintel = (v: number): Point => [x, h + clearance + 0.48, v];
  // Inferred concrete returns follow the unequal banks at each opening.
  for (let v = centre - 8; v < centre + 8; v += 4) {
   face(lintel(v), lintel(v + 4), rim(x, v + 4), rim(x, v), stone);
   face(rim(x, v), rim(x, v + 4), rim(x, v + 4, 0.26), rim(x, v, 0.26), cap);
  }
  face(portal(-width, clearance), portal(width, clearance), lintel(centre + 8), lintel(centre - 8), cap);
  // Approximate projecting coping over the skew opening.
  const ledge = (u: number, lift: number): Point => {
   const p = portal(u, lift);
   p[0] += s * [0.42, 0.65, 0.3][i];
   return p;
  };
  const top = clearance + 0.36;
  face(ledge(-width, clearance), ledge(width, clearance), ledge(width, top), ledge(-width, top), cap);
  for (const lift of [clearance, top])
   face(portal(-width, lift), portal(width, lift), ledge(width, lift), ledge(-width, lift), stone);
  const slope = (z - jz) / (x - jx);
  const join = (u: number, lift = 0) => {
   const off = u / Math.hypot(1, slope);
   return rim(jx - slope * off, jz + off, 0.115 + lift);
  };
  for (const sign of [-1, 1]) {
   const v = centre + 8 * sign,
    u = sign * width;
   face(portal(u, clearance), portal(u, top), ledge(u, top), ledge(u, clearance), stone);
   const foot: Point = [x, h, v];
   face(portal(u), portal(u, clearance), lintel(v), foot, stone);
   face(foot, lintel(v), rim(x, v), rim(front, v), stone);
   face(portal(u), foot, rim(front, v), rim(front, v - sign * 4), stone);
   face(portal(u), rim(front, v - sign * 4), rim(front, centre), portal(0, -0.12), asphalt);
   face(join(0), join(sign * 2.1), portal(sign * 2.75), portal(), asphalt);
   face(
    join(sign * 1.77, 0.023),
    join(sign * 1.91, 0.023),
    portal(sign * 2.57, 0.02),
    portal(sign * 2.43, 0.02),
    paint
   );
  }
 });
 return lining.mesh();
}

export const passage: Passage = {
 floor: [6, rampFloor],
 approach: [14, rampApproach],
 grade: [1, gradeRamps],
 cut: [5, 'core', rampCut],
 draw: [5, champCocoRamps, 400]
};
