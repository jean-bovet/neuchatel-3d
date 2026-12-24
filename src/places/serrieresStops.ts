import * as T from 'three';
import {champ, port} from '../moving/littorailRoute';
import {iron, type Kit, type P} from './shared/kit';

type Section = (offset: number, rise: number) => P;
const concrete = 0xaca99f,
 cap = 0xd1ccba,
 paving = 0x817e76,
 rail = 0x4a5856;

// One cross section per bend. Deck, fascia and guard rails share the mitres.
function sections(points: P[]): Section[] {
 const normals = points.slice(1).map(([x, , z], i) => new T.Vector2(points[i][2] - z, x - points[i][0]).normalize());
 return points.map(([x, y, z], i) => {
  const a = normals[i - 1] ?? normals[0],
   b = normals[i] ?? a,
   n = a.clone().add(b).normalize();
  n.divideScalar(Math.max(0.5, n.dot(b)));
  return (v, h) => [x + n.x * v, y + h, z + n.y * v];
 });
}

function ribbon(k: Kit, rows: Section[], a: number, h: number, b: number, j: number, color: number, asphalt = false) {
 const positions: number[] = [],
  index: number[] = [];
 rows.forEach((p, i) => {
  positions.push(...p(a, h), ...p(b, j));
  const n = i * 2;
  if (i) index.push(n - 2, n - 1, n, n, n - 1, n + 1);
 });
 const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 g.setIndex(index);
 g.computeVertexNormals();
 k.add(g, [0, 0, 0], color, asphalt ? 'asphalt' : 'solid');
}

function guard(k: Kit, rows: Section[], side: number) {
 rows.forEach((p, i) => {
  const q = rows[i + 1];
  if (!q) return;
  const a = new T.Vector3(...p(side, 0)),
   b = new T.Vector3(...q(side, 0));
  const count = Math.ceil(a.distanceTo(b) / 2.45);
  for (let j = 0; j < count; j++) {
   const [x, y, z] = a.clone().lerp(b, j / count);
   k.bar([x, y, z], [x, y + 1.13, z], 0.037, rail, 5);
  }
  for (const h of [0.37, 0.74, 1.13]) k.bar(p(side, h), q(side, h), h === 1.13 ? 0.043 : 0.021, rail, 5);
 });
 const end = rows[rows.length - 1];
 k.bar(end(side, 0), end(side, 1.13), 0.037, rail, 5);
}

function path(k: Kit, points: P[], width: number, depth: number, fenced = false) {
 const rows = sections(points),
  w = width / 2;
 ribbon(k, rows, -w, 0, w, 0, paving, true);
 ribbon(k, rows, -w, -depth, -w, 0, concrete);
 ribbon(k, rows, w, 0, w, -depth, concrete);
 if (!fenced) return;
 ribbon(k, rows, w, -depth, -w, -depth, 0x817f78);
 for (const s of [-1, 1]) {
  ribbon(k, rows, s * w - 0.06, 0.02, s * w + 0.06, 0.02, cap);
  guard(k, rows, s * (w - 0.06));
 }
}

// OSM path 121941269 projected onto the rail axis (chainage, offset,
// estimated surface height). Keep the verge and pavement on common rows.
function lakeside(k: Kit, at: (d: number) => Section) {
 const profile = [
  [97.5, 7.4, 3.57],
  [110.8, 7.4, 3.55],
  [142.5, 6.4, 3.57],
  [175.8, 6.7, 3.63],
  [207.8, 8, 3.58],
  [254, 7.6, 3.32],
  [281.5, 7.5, 3.56],
  [347.2, 8, 3.58],
  [389.1, 8.5, 3.59],
  [433.1, 8.7, 3.53],
  [475.9, 8.9, 3.47],
  [577.5, 8.4, 3.4],
  [676.8, 8.6, 3.26],
  [705.1, 7.9, 3.19],
  [715.2, 8.3, 3.23],
  [740.1, 9.2, 3.17],
  [758.5, 6.9, 3.14],
  [767.6, 6.5, 3.12]
 ];
 const rows: Section[] = [],
  bank: Section[] = [];
 profile.slice(1).forEach(([d, v, y], i) => {
  const [a, b, c] = profile[i],
   count = Math.ceil((d - a) / 4);
  for (let j = i ? 1 : 0; j <= count; j++) {
   const f = j / count,
    distance = a + (d - a) * f,
    p = at(distance),
    offset = b + (v - b) * f,
    h = c + (y - c) * f - p(0, 0)[1];
   rows.push((s, r) => p(offset + s, h + r));
   // On the platform side the bank rises to the back of the retaining
   // face. Taper down to the ballast shoulder outside the boarding area.
   const blend =
    T.MathUtils.smoothstep(distance, champ - 21, champ - 17) *
    (1 - T.MathUtils.smoothstep(distance, champ + 25, champ + 29));
   bank.push((s, r) => (s ? p(offset - 1.46, h - 0.04 + r) : p(1.78 + 1.8 * blend, -0.56 + 0.68 * blend + r)));
  }
 });
 ribbon(k, bank, 0, 0, 1, 0, 0x8f926d, true);
 ribbon(k, rows, -1.46, 0, 1.46, 0, paving, true);
 ribbon(k, rows, -1.46, -1.5, -1.46, 0, concrete);
 ribbon(k, rows, 1.46, 0, 1.46, -1.5, concrete);
 ribbon(k, rows, 1.46, 0.018, 1.62, 0.018, cap);
 ribbon(k, rows, 1.62, 0.018, 1.62, -0.18, concrete);
}

// Descending flights, with ends flush at both landings.
function stairs(k: Kit, a: P, b: P) {
 const count = Math.ceil((a[1] - b[1]) / 0.17),
  dx = b[0] - a[0],
  dz = b[2] - a[2];
 const length = Math.hypot(dx, dz),
  run = length / count,
  rise = (a[1] - b[1]) / count;
 k.at(a, Math.atan2(-dz, dx), () => {
  for (let i = 0; i < count; i++) {
   k.box([(i + 0.5) * run, -rise * i - 0.24, 0], [run + 0.01, 0.48, 1.95], concrete);
   k.box([(i + 1) * run - 0.044, 0.008 - rise * i, 0], [0.085, 0.02, 1.94], cap);
  }
 });
 const rows = sections([a, b]);
 for (const s of [-0.92, 0.92]) guard(k, rows, s);
}

export function serrieresStops(k: Kit, at: (d: number) => Section) {
 // OSM 1125456845 extends past the western cut. Keep the track-facing
 // edge parallel to the modelled rail even on the bend at Champ-Bougin.
 function platform(start: number, end: number, side: number, width: number) {
  const n = Math.ceil((end - start) / 3),
   rows = Array.from({length: n + 1}, (_, i) => at(start + ((end - start) * i) / n));
  const edge = side * 1.52,
   back = edge + side * width,
   l = Math.min(edge, back),
   r = Math.max(edge, back);
  ribbon(k, rows, l, 0.22, r, 0.22, 0x928e84, true);
  ribbon(k, rows, l, -1.65, l, 0.22, concrete);
  ribbon(k, rows, r, 0.22, r, -1.65, concrete);
  ribbon(k, sections([rows[0](l, 0.22), rows[0](r, 0.22)]), 0, 0, 0, -1.87, concrete);
  ribbon(k, sections([rows[n](l, 0.22), rows[n](r, 0.22)]), 0, -1.87, 0, 0, concrete);
  ribbon(k, rows, edge - 0.105, 0.23, edge + 0.105, 0.23, cap);
  const line = edge + side * 0.29;
  ribbon(k, rows, line - 0.075, 0.235, line + 0.075, 0.235, 0xfff4cf);
  ribbon(k, rows, back - 0.075, 0.23, back + 0.075, 0.23, cap);
  for (const d of [start + 5, end - 6]) {
   const p = at(d),
    a = p(back - side * 0.16, 0.22),
    b = p(edge, 0);
   k.at(a, Math.atan2(b[0] - a[0], b[2] - a[2]), () => {
    k.post([0, 1.32, 0], 0.052, 0.052, 2.64, iron, 6);
    k.box([0, 2.6, 0], [1.76, 0.45, 0.09], 0x154572);
    k.box([0, 2.6, 0], [1.2, 0.074, 0.1], 0xeceadb);
   });
  }
 }
 platform(0, port + 61.4, -1, 1.88);
 platform(champ - 21, champ + 29, 1, 2.12);

 // Port crossing 1314191700. Leave the rail heads and flangeways open.
 const crossing = [at(port + 59), at(port + 61.35)];
 for (const [a, b] of [
  [-1.52, -0.59],
  [-0.42, 0.42],
  [0.59, 1.86]
 ])
  ribbon(k, crossing, a, a === -1.52 ? 0.22 : -0.025, b, -0.025, 0x534f49);
 path(
  k,
  [at(port + 60.17)(1.8, -0.025), [-1744.52, 3.52, 1054.29], [-1751.41, 3.42, 1053.53], [-1754.8, 3.43, 1059.5]],
  2,
  1
 );
 path(k, [[-1808.16, 3.08, 1056.45], [-1766.19, 3.35, 1060.3], at(97.9)(7.4, -0.23)], 3, 1.5);
 // Concrete rail-side retaining lip above the lower walk. Stop short
 // of the crossing so the sloping entrance remains open.
 const wall = Array.from({length: 28}, (_, i) => at(i * 3));
 ribbon(k, wall, 1.84, -1.65, 1.84, -0.32, concrete);
 ribbon(k, wall, 1.84, -0.32, 2.09, -0.32, cap);
 ribbon(k, wall, 2.09, -0.32, 2.09, -1.65, concrete);
 lakeside(k, at);

 // Champ-Bougin. Join both platform ends to path 121941269.
 path(
  k,
  [
   [-1225.23, 3.13, 629.71],
   [-1217.93, 3.28, 636.98]
  ],
  2.9,
  1
 );
 path(k, [at(champ - 20)(2.7, 0.22), [-1271.06, 3.52, 672.56], [-1267.33, 3.2, 675.32]], 1.85, 0.9);
 path(k, [at(champ + 28)(2.67, 0.22), [-1227.66, 3.31, 628.01], [-1225.23, 3.13, 629.71]], 1.85, 0.9);
 bridges(k);
}

function bridges(k: Kit) {
 // 389767766 spans both carriageways and the contact line. The lake
 // end has a stair down to the cycle path and a separate bank approach.
 const north: P = [-1272.26, 10.95, 627.1],
  south: P = [-1238.21, 10.95, 658.95];
 // Leave open landings at the stair junctions on either bank.
 path(k, [[-1294.03, 10.18, 624.26], [-1284.27, 9.83, 620.42], [-1280.85, 9.8, 620.1], north], 2.6, 2);
 path(
  k,
  [
   [-1271.16, 10.95, 628.13],
   [-1239.31, 10.95, 657.92]
  ],
  2.6,
  0.58,
  true
 );
 for (const [x, y, z] of [north, south]) k.at([x, y, z], -0.752, () => k.box([0, -0.29, 0], [3.2, 0.6, 3.2], concrete));
 stairs(k, [-1271.16, 10.95, 626.04], [-1259.58, 3.26, 614.91]);
 stairs(k, [-1237.16, 10.95, 657.81], [-1217.93, 3.28, 636.98]);
 path(k, [south, [-1244.62, 6.12, 687.82]], 2.35, 2.4);
 // 39968688 bends above the motorway. Continue both approaches including
 // the reversing ramp on the lake side (39968686 / 39968687).
 path(
  k,
  [
   [-1652.75, 4.15, 903.07],
   [-1641.32, 5.45, 912.25],
   [-1621.14, 9.5, 926.53],
   [-1610.19, 11.5, 934.38],
   [-1574.35, 11.5, 960.16],
   [-1558.29, 11.5, 979.31],
   [-1532.69, 8.48, 975.27],
   [-1529.71, 8.42, 976],
   [-1529.52, 8.36, 978.49],
   [-1556.13, 3.97, 982.91],
   [-1559.38, 3.88, 982.91],
   [-1562.19, 3.56, 978.89]
  ],
  2.12,
  0.62,
  true
 );
 for (const [x, y, z] of [
  north,
  south,
  [-1621.14, 9.5, 926.53],
  [-1610.19, 11.5, 934.38],
  [-1574.35, 11.5, 960.16],
  [-1558.29, 11.5, 979.31],
  [-1532.69, 8.48, 975.27]
 ]) {
  k.box([x, y - 6, z], [0.82, 11, 0.82], concrete);
 }
}
