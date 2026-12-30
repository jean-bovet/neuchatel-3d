import type {Passage} from './passages';
import type {RoadCut} from './rail';
import * as T from 'three';
import {tunnelMesh} from './tunnelMesh.ts';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// OSM 317253539 (© OpenStreetMap contributors), clipped to the 2 m
// district grid on the west and the 20/7 m graded grid on the east.
const west = -1952,
 east = -1850,
 step = 20 / 7,
 half = 3.76,
 clear = 4.65;
const axis = [
 [west, 1002.11],
 [-1928.77, 997.3],
 [-1913.77, 995.52],
 [-1899.76, 995.9],
 [east, 1003.34]
];
// Approximate grade between the exposed swissALTI3D samples. The first
// 10.1 m sample of the west approach already includes part of the roof.
const datum = (x: number) => 7.65 - ((x - west) * 3.15) / (east - west);
// swissTLM3D gallery, © swisstopo, plus the 115 mm asphalt lift.
// Retain the western slab over the A5 and both approach joins.
function level(x: number) {
 const bend = axis[3][0],
  low = east - 10;
 if (x <= bend || x >= east) return datum(x);
 const floor = 4.2 + 0.115;
 if (x < low) return datum(bend) + ((x - bend) * (floor - datum(bend))) / (low - bend);
 return floor + ((x - low) * (datum(east) - floor)) / (east - low);
}
function centre(x: number) {
 let i = 1;
 while (i < axis.length - 1 && axis[i][0] < x) i++;
 const [a, b] = axis[i - 1],
  [c, d] = axis[i];
 return b + ((x - a) * (d - b)) / (c - a);
}

export function jeanrenaudFloor(x: number, y: number, z: number) {
 if (x < west - 2 || x > east + step || z < 991 || z > 1009) return;
 const h = level(x);
 if (y >= h - 1 && y < h + clear && Math.abs(z - centre(x)) < half) return h;
}

const joins = [
 [-1959, 1003.79],
 [-1840, 1004.38]
];
export function jeanrenaudApproach(r: Geography['roads'][number]) {
 if (r.id === 317253531) return {...r, points: [joins[0], ...r.points.slice(1)]};
 if (r.id === 1312955107) return {...r, points: [...r.points.slice(0, -1), joins[1]]};
 return r;
}

// Refine only the missing squares on the RC5 side of the A5 boundary.
export function jeanrenaudCells(add: (x: number, z: number) => void) {
 add(-1870, 990);
 add(-1850, 990);
}

export function jeanrenaudCut(x: number, z: number, w = 1, h = 1) {
 if (x === west - 2) return z >= 996 && z < 1008;
 // Up to the wall of the A5 the road takes one more row, and the square behind.
 const row = z + h * step > 1010 - step + 0.01 ? 1 : 0;
 return (
  x < east + step - 0.01 &&
  x + w * step > east - row * step + 0.01 &&
  z < 1010 - 0.01 &&
  z + h * step > 990 + 2 * step + 0.01
 );
}

// swissALTI3D climbs evenly from the top of the east portal to the path
// 1125456843. The 20 m grid runs it down to the road, up to 2 m lower.
const crest = 11.4;

export function gradeJeanrenaud(p: Float32Array) {
 for (let i = 0; i < p.length; i += 3) {
  const x = p[i],
   z = p[i + 2];
  if (x < -1962 || x > -1830 || z <= 990 || z >= 1010) continue;
  const d = Math.abs(z - centre(x));
  if (x >= west && x <= east) {
   // Keep the landscaped path on top. Restore the smeared south shoulder
   // without moving the motorway grid on the other side of z = 1010.
   if (d < 6.8 || x === east || x === west)
    p[i + 1] = Math.max(p[i + 1], datum(x) + clear + (x === east || x === west ? 0.65 : 0.42));
   if (x > east - 9) p[i + 1] = Math.max(p[i + 1], crest + (east - x) * 0.055);
  } else if (x < west && z <= 996) {
   p[i + 1] = Math.max(p[i + 1], 12.82);
  } else if (x > east && x < -1841 && z < 996) {
   p[i + 1] = Math.max(p[i + 1], crest - (996 - z) / 4);
  } else if (d < 5.9 || (x > east && z >= 998 && x < -1830)) {
   const t = x < west ? (-1960 - x) / 2 : (x + 1838) / 8;
   const f = Math.max(0, Math.min(1, t));
   p[i + 1] = (1 - f) * (level(x) - 0.115) + f * p[i + 1];
  }
 }
}

// The path above the west portal climbs half a metre to the bank past it.
const ledge = (x: number) => 12.82 + 0.5 * Math.max(0, Math.min(1, (west - 8 - x) / 4));

// Carry the path and its spur to the steps over the projecting returns,
// above the terrain lowered for the carriageway. The path comes down to the
// asphalt over its last 3 m, at the car park of Chaussée Isabelle-de-Charrière.
export function jeanrenaudPath(id: number | undefined, x: number, y: number, z = 0) {
 if (id === 1125456843) {
  if (x < -1998.4) return y - 0.12 * Math.min(1, (-1998.4 - x) / 3);
  if (x >= west - 14 && x <= west + 2) return Math.max(y, ledge(x));
 }
 if (id === 553052867 && x > east - 1.5) return Math.max(y, crest);
 // Crests stand between the edges of a path, where no point reads them: on the
 // way to the harbour steps, at the top of the steps above the passage and
 // twice on the spur to Rue Guillaume-Farel.
 if (id === 553052865 && x < -1868 && x > -1873) return y + 0.12;
 if (id === 464078814 && x > -1852 && z < 1049.36) return Math.max(y + 0.04, x > -1848.2 ? 9.95 : 0);
 if (id === 464078814 && x > -1848.2) return Math.max(y, 9.95);
 // The spur dips under the asphalt of that street over its last half metre.
 if (id === 553052871 && z < 947.5) return y - 0.02 * Math.min(1, (947.5 - z) / 0.3);
 if (id === 553052871) return y + (z > 971 && z < 978 ? 0.09 : z > 988 && z < 992 ? 0.05 : 0);
 return y;
}

// Walkers normally use the survey. On this covered stretch it can
// place their feet below the restored path and inside the lining.
export function jeanrenaudCover(x: number, z: number, y: number) {
 if (x >= west - 14 && x < west && z >= 994 && z < 998) return Math.max(y, ledge(x));
 if (x < west || x > east || z < 990 || z > 1010 || Math.abs(z - centre(x)) >= 5) return y;
 return Math.max(y, datum(x) + clear + 0.42);
}

export function jeanrenaud(ground: Pick<CameraGround, 'height'>, face: Face) {
 const stone = new T.Color(0x80817e),
  edge = new T.Color(0xadaea6),
  bank = new T.Color(0x67764e),
  asphalt = new T.Color(0x555656);
 // Stitch the raised edge of the district to the adjacent graded cells.
 // The two grids meet at the same x but subdivide the edge differently.
 const seam = (z: number, side: number): Point => [-1950, ground.height(-1950 + side * 0.001, z), z];
 const stops = [992, 994, 996, 998, 1000, 1002, 1004, 1006, 1008, 1010];
 for (let i = 1; i < 7; i++) stops.push(990 + i * step);
 let last = 990;
 for (const z of stops.sort((a, b) => a - b)) {
  face(seam(last, -1), seam(last, 1), seam(z, 1), seam(z, -1), bank);
  last = z;
 }
 // SWISSIMAGE shows a concrete wall below the path (1125456843). Close the
 // drop under its south edge, from the portal to the bank.
 const foot = (x: number, up?: boolean): Point => {
  const z = 998.12 + 0.222 * (x - west);
  return [x, up ? ledge(x) + 0.12 : ground.height(x, z) - 0.4, z];
 };
 for (let x = west - 14; x < west; x += 2) face(foot(x, true), foot(x + 2, true), foot(x + 2), foot(x), stone);
 for (const [j, x] of [west, east].entries()) {
  const s = j ? 1 : -1,
   dx = j ? step : 2,
   north = j ? 990 + 2 * step : 996,
   rows = j ? 4 : 6,
   z = centre(x),
   y = level(x),
   top = j ? crest : y + clear + 0.52;
  const rim = (v: number, d = 0): Point => [x + s * d, ground.height(x + s * d, v), v];
  const at = (v: number, h: number, d = 0): Point => [x + s * d, h, v + centre(x + s * d) - z];
  for (let i = 0; i < rows; i++) {
   const a = north + dx * i,
    b = a + dx;
   face(at(a, top), at(b, top), rim(b), rim(a), bank);
   face(at(a, y - 0.16), at(b, y - 0.16), rim(b, dx), rim(a, dx), asphalt);
  }
  // SWISSIMAGE shows opposite skews. Interpret each as a straight
  // concrete lintel with one long return on the uphill side.
  const reach = j ? 9 : 6;
  const [a, b] = joins[j];
  const join = (u: number): Point => {
   const m = j ? 0.09 : -0.238,
    v = (u * (j ? 3.5 : 3)) / Math.hypot(1, m),
    l = a - v * m;
   return [l, ground.height(l, b + v) + (j ? 0.115 : 0.025), b + v];
  };
  for (const sign of [-1, 1]) {
   const u = z + sign * half,
    v = north + (sign > 0 ? rows * dx : 0),
    d = sign < 0 ? reach : 0.3,
    w = u + sign * 0.36;
   // Between the two east portals the ground stays level to the foot of the
   // drawn wall. Its own squares climbed 7 m there, in front of that wall.
   if (j && sign > 0) {
    const near = at(v, y - 0.16),
     far = (d: number): Point => [x + d, ground.height(x + d, 1010), 1010];
    const [a, h] = far(-step);
    // A strip behind the wall, so that no slit shows at its foot, and a cap
    // between the lintel and the grass on the wall.
    face(near, [a, h, 1009.6], far(-step), far(0), edge);
    face(near, far(0), far(step), rim(v, dx), edge);
    face(rim(v), rim(v, -0.3), [x - 0.3, top, v + 0.2], [x, top, v + 0.2], bank);
   } else face(at(v, y - 0.16), rim(v, dx), rim(v), at(v, top), bank);
   face(at(u, y), at(u, top), at(v, top), at(v, y - 0.16), stone);
   face(at(u, y), at(u, top), at(u, top, d), at(u, level(x + s * d) - 0.2, d), stone);
   face(at(u, top), at(w, top), at(w, top, d), at(u, top, d), edge);
   face(at(w, y), at(w, top), at(w, top, d), at(w, level(x + s * d) - 0.2, d), stone);
   face(at(u, level(x + s * d) - 0.2, d), at(u, top, d), at(w, top, d), at(w, level(x + s * d) - 0.2, d), edge);
   face(at(z, y), at(u, y), join(sign), join(0), asphalt);
   const kerb = join(sign),
    lip: Point = [kerb[0], kerb[1] + 0.13, kerb[2]],
    inner = u - sign * 0.55;
   face(at(inner, y), at(inner, y + 0.16), lip, kerb, stone);
   face(at(inner, y + 0.16), at(u, y + 0.16), [lip[0], lip[1], lip[2] + sign * 0.55], lip, edge);
  }
  const l = z - half,
   r = z + half;
  face(at(l - 0.36, top), at(l - 0.36, top, reach), rim(north, reach), rim(north), bank);
  face(at(l - 0.36, top, reach), at(l - 0.36, y - 0.3, reach), rim(north, reach), rim(north, reach), stone);
  face(
   at(z - 0.07, y + 0.018),
   at(z + 0.07, y + 0.018),
   [a, join(0)[1] + 0.018, b + 0.07],
   [a, join(0)[1] + 0.018, b - 0.07],
   edge
  );
  for (const h of [y + clear, top]) face(at(l, h), at(r, h), at(r, h, 0.3), at(l, h, reach), h === top ? bank : stone);
  face(at(l, y + clear, reach), at(r, y + clear, 0.3), at(r, top + 0.18, 0.3), at(l, top + 0.18, reach), edge);
 }

 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 // A single unlit lining. Two extra sections let daylight fall off
 // near the portals without subdividing the whole road.
 const stations = [west, west + 10, ...axis.slice(1, -1).map(p => p[0]), east - 10, east];
 function strip(u: number, h: number, v: number, k: number, tint: number, lamp = false) {
  const color = new T.Color(tint);
  for (const [i, x] of stations.entries()) {
   const n = positions.length / 3,
    y = level(x),
    z = centre(x);
   positions.push(x, y + h, z + u, x, y + k, z + v);
   const f = lamp ? 1.6 : x === west || x === east ? 0.48 : 0.16;
   for (let j = 0; j < 2; j++) colors.push(color.r * f, color.g * f, color.b * f);
   if (i) indices.push(n - 2, n - 1, n, n, n - 1, n + 1);
  }
 }
 strip(-half, 0, half, 0, 0x59595a);
 strip(-0.07, 0.018, 0.07, 0.018, 0xfaf9e8);
 strip(half, clear, -half, clear, 0x636363);
 for (const s of [-1, 1]) {
  const u = s * half;
  strip(u, 0, u, clear, 0xe3e2db);
  strip(u, 0.16, u - s * 0.55, 0.16, 0x999995);
  strip(u - s * 0.55, 0, u - s * 0.55, 0.16, 0xbbbbb5);
  strip(s * 2, clear - 0.025, s * 2.12, clear - 0.025, 0xffeed6, true);
 }
 return tunnelMesh('Quai Jeanrenaud', positions, colors, indices);
}

const inPatch = ({open, minZ, minX}: RoadCut) => open && minZ === 990 && minX <= -1850;

export const passage: Passage = {
 floor: [38, jeanrenaudFloor],
 approach: [5, jeanrenaudApproach],
 cells: [0, jeanrenaudCells],
 cut: [0, 'serrieres', jeanrenaudCut],
 portal: [7, inPatch, jeanrenaudCut],
 bank: [
  3,
  (cut, points) => {
   if (inPatch(cut)) gradeJeanrenaud(points);
  }
 ],
 draw: [32, jeanrenaud, 300],
 details: {quay: gradeJeanrenaud, bed: jeanrenaudPath}
};
