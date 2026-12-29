import type {Geography, TerrainGrid} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';

type Track = {points: number[][]; id: number; layer?: string; tunnel?: string; bridge?: string; covered?: string};
type Batch = {positions: number[]; indices: number[]; edges: number[]; colors: number[]};
export type Section = {
 x: number;
 z: number;
 d: number;
 left: number;
 right: number;
 nx: number;
 nz: number;
 y: number;
 fan?: boolean;
 flat?: boolean;
 deck?: boolean;
 shade?: number;
};
export type Span = (a: Section, b: Section) => void;
// Centre of each pair of OSM endpoints, north to south. Heights are
// ballast tops above 429 m LN02. DTM2 gives 473.1 and 473.6 m outside;
// raise the north to meet the modelled viaduct within the 3.4% grade.
export const railBores = [
 {
  ways: [32115121, 37214730],
  start: [-976.395, 69.015, 45.65],
  end: [-998.695, 122.1, 44.72],
  width: 4.8,
  lips: [4.5, 1],
  exitGrade: 0.018
 }
].map(({ways, start: [x, z, y], end: [u, v, h], width, lips, exitGrade}) => {
 const length = Math.hypot(u - x, v - z),
  dx = (u - x) / length,
  dz = (v - z) / length,
  level = (d: number) => (d > length ? h + (d - length) * exitGrade : y + ((h - y) * d) / length);
 return {ways, x, z, dx, dz, length, width, level, start: -lips[0], end: length + lips[1]};
});

// Champréveyres, OSM 33900010 and the first chord of 33900009.
// Interpreted transition from the coarse hillside to the DTM2 cutting.
export const champAxis = (x: number) =>
 x < 2862.11 ? -1948.91 + (2862.11 - x) * 0.70874 : -2028.13 + (2965.55 - x) * (x < 2965.55 ? 0.76585 : 20.82 / 30.47);
export const champLevel = (x: number) => 18.05 + (2965.55 - x) * (x < 2965.55 ? 0.0406 : 0.021);

// OSM 24515110 has a small change of bearing 15.57 m before the east
// portal. Keep both chords, including for the camera and the lining.
export const gibet = (() => {
 const nodes = [
  [-2125.95, 465.8],
  [-1558.02, 122.39],
  [-1544.7, 114.33]
 ];
 let length = 0;
 const legs = nodes.slice(1).map(([u, v], i) => {
  const [x, z] = nodes[i],
   size = Math.hypot(u - x, v - z),
   start = length;
  length += size;
  return {x, z, dx: (u - x) / size, dz: (v - z) / size, start, end: length};
 });
 // Inferred ballast levels between the surveyed approach heights.
 const level = (d: number) =>
  79.4 - Math.min(d, 0) * 0.032 - (Math.max(0, Math.min(d, length)) * 17.75) / length - Math.max(0, d - length) * 0.028;
 return {legs, length, level, width: 2.65};
})();

function railFloor(x: number, z: number) {
 if (x > -2190 && x < -1520 && z > 95 && z < 510) {
  const {legs, length, level, width} = gibet;
  const b = legs[x < legs[1].x ? 0 : 1],
   u = x - b.x,
   v = z - b.z,
   d = b.start + u * b.dx + v * b.dz;
  if (d >= -64 && d <= length + 18 && Math.abs(v * b.dx - u * b.dz) < width)
   return {y: level(d), shade: Math.max(0, Math.min(1, d / 7, (length - d) / 7))};
 }
 if (x >= 2749.6 && x <= 2990 && Math.abs(z - champAxis(x)) < (x < 2965.55 ? 4 : 3.2))
  return {y: champLevel(x), shade: Math.max(0, Math.min(1, (x - 2965.55) / 6))};
 for (const b of railBores) {
  const u = x - b.x,
   v = z - b.z,
   d = u * b.dx + v * b.dz;
  if (d >= -12 && d <= b.length + 12 && Math.abs(v * b.dx - u * b.dz) < b.width)
   return {y: b.level(d), shade: Math.max(0, Math.min(1, (d - b.start) / 7, (b.end - d) / 7))};
 }
}
const tagged = (s?: string) => s && s !== 'no' && s !== '0';

// Only expose mapped tunnels with a graded floor and an authored roof.
const openPassages = new Set([
 684786144, 1149092677, 1149633901, 40033754, 1149633896, 32275865, 1169604174, 1169604176, 36136022, 29247445,
 1150961601, 60690652, 58442143
]);
// A copy of the map saved by an earlier version holds Passage des Deurres
// without its floor grade. It stays closed there, with its cover, the
// ballast over it and its finer ground.
const floored = (r: Geography['roads'][number]) => r.id !== 58442143 || !!r.grade;
export function hiddenTunnel(r: Geography['roads'][number]) {
 return tagged(r.tunnel) && !(openPassages.has(r.id!) && floored(r));
}
export const openPassage = (g: Pick<Geography, 'roads'>, id: number) =>
 g.roads.some(r => r.id === id && !hiddenTunnel(r));

// Prébarreau, OSM 25648491. The last clear approach samples give
// approximate floor heights on either side of the wooded ridge.
export const prebarreau = [
 // x, z, level, inward direction, west and near edges of the terrain opening
 [-320.71, -27.59, 8.1, 1, -330, -30],
 [-342.87, -144.1, 17.4, -1, -354, -142]
];
const [[sx, sz, low], [nx, nz, high]] = prebarreau;
export const boreLength = Math.hypot(nx - sx, nz - sz),
 east = (nx - sx) / boreLength,
 south = (nz - sz) / boreLength;
export const boreLevel = (d: number) => low + 0.14 + ((high - low) * Math.max(0, Math.min(d, boreLength))) / boreLength;
export const borePoint = (u: number, h: number, d: number): [number, number, number] => [
 sx + east * d - south * u,
 boreLevel(d) + h,
 sz + south * d + east * u
];

// Select the deck only inside the vault. Ground, trees and cameras on
// the hill keep using the full survey height above the tunnel.
export function tunnelFloor(x: number, y: number, z: number) {
 const rail = railFloor(x, z);
 if (rail && y >= rail.y - 1 && y < rail.y + 7.25) return rail.y;
 if (x < -352 || x > -312 || z < -147 || z > -25) return;
 const d = east * (x - sx) + south * (z - sz),
  u = east * (z - sz) - south * (x - sx),
  h = boreLevel(d);
 if (d >= -1 && d <= boreLength + 1 && y >= h - 1 && u * u + Math.max(1.8, y - h) ** 2 < 6.95 ** 2) return h;
}

// The 4 m DTM mixes the railway crest into the roads below.
// Approximate floors from the flanking LN02 samples. Include one
// interpolation cell beyond the walks, then blend back into the banks.
export function gradeUnderpasses(t: TerrainGrid) {
 const dx = t.width / (t.columns - 1),
  dz = t.depth / (t.rows - 1);
 // Keep the lower edge below the sloping roadway at both openings.
 for (const [, , floor, sign, west, front] of prebarreau) {
  for (let x = west; x <= west + 20; x += dx)
   for (let k = 0; k <= 1; k++) {
    const i = (x - t.minX) / dx,
     j = (front + k * sign * dz - t.minZ) / dz;
    if (i >= 0 && j >= 0 && i < t.columns && j < t.rows)
     t.heights[j * t.columns + i] = 429 + floor - (sign < 0 && !k ? 0.32 : 0);
   }
 }
 for (let j = Math.max(0, Math.ceil((-537 - t.minZ) / dz)); j < t.rows; j++) {
  const z = t.minZ + j * dz;
  if (z > -415) break;
  for (let i = Math.max(0, Math.ceil((-16 - t.minX) / dx)); i < t.columns; i++) {
   const x = t.minX + i * dx;
   if (x > 126) break;
   const k = j * t.columns + i;
   if (x > 98) {
    // Chemin du Pertuis-du-Sault climbs north between the portals.
    const offset = Math.abs(x - 108.9 + 0.2 * (z + 496.13));
    const w = Math.min(1, (7 - offset) / 2, (-485 - z) / 7, (z + 536) / 9);
    if (w > 0) t.heights[k] += w * (429 + 44.1 - 0.092 * (z + 496.13) - t.heights[k]);
    continue;
   }
   const path = x < 12;
   const offset = path
    ? Math.abs(x + 0.71 - 0.383 * (z + 427.58))
    : Math.abs(z + 476.66 - 0.05 * (x - 43.8) - 0.212 * Math.max(0, x - 59.93) - 0.37 * Math.max(0, x - 78.67));
   const w = path
    ? Math.min(1, (7 - offset) / 2, (-419 - z) / 5, (z + 447) / 4)
    : Math.min(1, (15 - offset) / 2, (x - 26) / 10, (96 - x) / 9);
   if (w <= 0) continue;
   const h = path ? 43.4 - 0.075 * (z + 422) : 44 - 0.073 * (x - 43.8);
   t.heights[k] += w * (429 + h - t.heights[k]);
  }
 }
}

// Chemin de Belleroche rises onto the landing of the footbridge, then falls
// by 4 cm a metre to the lane on the ledge.
export const bellerocheLanding = (z: number) => 45.72 - 0.04 * Math.max(0, -945 - z) - 0.09 * Math.max(0, z + 940);

// Approximate road profile along Rue de Gibraltar, in local metres.
// Interpolate between the surveyed approaches beneath the station yard.
const gibraltar = [
 [1127, -886, 27.7],
 [1115, -913, 30.2],
 [1108, -940, 32.9],
 [1112, -957, 34.5],
 [1135, -979, 37.4],
 [1154, -996, 39.6],
 [1176, -1012, 42.4],
 [1182, -1021, 43.2],
 [1156, -1072, 45.9]
];
// Distance from a graded line and its height there, no farther than reach.
function gradeLine(line: number[][], x: number, z: number, reach: number) {
 let distance = reach,
  height = 0;
 for (let i = 1; i < line.length; i++) {
  const [u, v, a] = line[i - 1],
   [r, s, b] = line[i],
   dx = r - u,
   dz = s - v;
  const t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
  const d = Math.hypot(x - u - t * dx, z - v - t * dz);
  if (d < distance) {
   distance = d;
   height = a + t * (b - a);
  }
 }
 return [distance, height];
}
const yardCut = (x: number, z: number) => z < -1015 && z > -1077 && Math.abs(x - 1169 - 0.507 * (z + 1046)) < 15;

// Small inserts in the outer 20 m grid. Retain each perimeter at the
// original height. Both roads and the camera sample the refined triangles.
export const roadCuts = [
 {
  minX: -1430,
  minZ: 410,
  width: 40,
  depth: 60,
  columns: 9,
  rows: 13,
  grade(x: number, z: number, h: number) {
   // Grise-Pierre. Approximate the buried floor between surveyed portals.
   const offset = Math.abs(x + 1401.64 - 0.6 * (z - 453.19));
   if (z <= 440 && z >= 430 && x <= -1410) return 42.8 - 0.035 * (x + 1412);
   const w = Math.min(1, (16 - offset) / 7, (z - 421) / 10, (470 - z) / 7);
   return h + Math.max(0, w) * (42.3 - 0.03 * (z - 453.19) - h);
  }
 },
 {
  minX: 2310,
  minZ: -1750,
  width: 80,
  depth: 60,
  columns: 17,
  rows: 13,
  grade(x: number, z: number, h: number) {
   // Favarge drops to the east. Fit the approaches independently of the
   // railway grade, easing out on either side of the covered section.
   const u = x - 2335,
    d = Math.abs(z + 1712 - 0.475 * u + 0.28 * Math.max(0, u - 16));
   const w = Math.min(1, (16 - d) / 6, (u + 25) / 13, (50 - u) / 18);
   const y = 47.8 - 0.136 * u + 0.008 * Math.max(0, u - 16) - 0.066 * Math.min(0, u);
   return h + Math.max(0, w) * (y - h);
  }
 },
 {
  minX: 1070,
  minZ: -1090,
  width: 160,
  depth: 200,
  columns: 33,
  rows: 41,
  grade(x: number, z: number, h: number) {
   // Preserve the upper landings, especially Belleroche on the east rim.
   // Keep the building foundation above the inside of the bend.
   if (x >= 1145 && x <= 1155 && z >= -980 && z <= -970) return h;
   if (x <= 1085 && z >= -935 && z <= -920) return 48.1 - 0.045 * (x - 1080);
   if (x >= 1120 && x <= 1130 && z >= -955 && z <= -935) return bellerocheLanding(z);
   // Continue the upper lane around the hairpin below the north bank.
   if (x >= 1155 && x <= 1220 && z >= (x >= 1200 ? -945 : -940) && z <= -930)
    return Math.min(h, 41.6 - 0.055 * (x - 1210) - 0.095 * (z + 940));
   if (x === 1115 && z >= -955 && z <= -945) return 33.3 - 0.09 * (z + 945);
   const [dist, target] = gradeLine(gibraltar, x, z, 17);
   return h + (target - h) * Math.min(1, (17 - dist) / 6);
  }
 }
];

export type RoadCut = (typeof roadCuts)[number] & {
 open?: boolean;
 // On the edge with another insert that has the same points there.
 shared?: (x: number, z: number) => boolean;
};
export function cutPositions(cut: RoadCut, ground: Pick<CameraGround, 'height'>) {
 const {columns, rows, minX, minZ, width, depth} = cut;
 const xyz = new Float32Array(columns * rows * 3);
 for (let j = 0; j < rows; j++)
  for (let i = 0; i < columns; i++) {
   const x = minX + (width * i) / (columns - 1),
    z = minZ + (depth * j) / (rows - 1),
    h = cut.open ? 0 : ground.height(x, z);
   const inner = cut.open || (i && j && i < columns - 1 && j < rows - 1) || cut.shared?.(x, z);
   const at = 3 * (i + j * columns);
   xyz[at] = x;
   xyz[at + 1] = inner ? cut.grade(x, z, h) : h;
   xyz[at + 2] = z;
  }
 return xyz;
}

// Intersect the two offset edges once per vertex. A bounded mitre keeps
// short switchbacks from developing spikes at acute turns.
export function roadOffsets(points: number[][], width: number) {
 const normals = points.slice(1).map(([x, z], i) => {
  const [a, b] = points[i],
   l = Math.hypot(x - a, z - b) || 1;
  return [(b - z) / l, (x - a) / l];
 });
 return points.map((_, i) => {
  const a = normals[i - 1] ?? normals[0],
   b = normals[i] ?? a;
  const dot = a[0] * b[0] + a[1] * b[1];
  if (dot < -0.88) return [a[0] * width, a[1] * width];
  const scale = width / Math.max(1 + dot, 0.59);
  return [(a[0] + b[0]) * scale, (a[1] + b[1]) * scale];
 });
}

export const stationAngle = Math.atan2(67.3, 135.7);
export const platformAxes = [-6.54, -11.35, -21.19, -26.38, -36.38, -40.79];
const C = Math.cos(stationAngle),
 S = Math.sin(stationAngle);
const along = (x: number, z: number) => C * (x - 540) - S * (z + 694);
const across = (x: number, z: number) => S * (x - 540) + C * (z + 694);
const at = (u: number, v: number) => [540 + C * u + S * v, -694 - S * u + C * v];

// The outer 20 m grid interpolates straight over the Vauseyon cutting.
// Replace complete cells. At the edge keep the original triangle heights.
export const cutting = {minX: -1230, minZ: 110, width: 240, depth: 260};
export const eastCut = {minX: 1450, minZ: -1430, width: 660, depth: 280};
// Carry the same road plane through the two approach meshes, kerbs and
// bridge. Smoothly return to the survey away from the cut.
export function rimHeight(x: number, z: number, ground: number) {
 if (Math.abs(x - 1895) > 32 || Math.abs(z + 1331) > 32) return ground;
 const t = Math.max(0, Math.min(1, (32 - Math.hypot(x - 1895, z + 1331)) / 17));
 return ground + (43.35 + 0.025 * (z + 1331) - ground) * t * t * (3 - 2 * t);
}
// The survey puts the street 2.7 m higher at both lips of this short bridge.
// The deck and its approaches stand there on retaining faces, while the
// ground above keeps the banks of the cutting. Level of the south lip.
export const muletsDeck = 46.12;
// Chemin des Mulets above the Bern line, where the 20 m grid mixes the
// lane with garden walls up to 3 m higher. A straight fit to the survey
// (within 10 cm) levels lane and kerbs, short of the footpath uphill.
function muletsLane(x: number, z: number, ground: number) {
 if (x < 2003 || x > 2088) return ground;
 const d = 0.94 * Math.abs(z - Math.max(-1408.8, -1383.42 - 0.3623 * (x - 2003.43)));
 return ground + (39.55 - 0.0816 * (x - 2003.43) - ground) * Math.max(0, Math.min(1, (7 - d) / 1.5, (x - 2003) / 10));
}
// The short Mulets box has a modelled roof and shares the Bern line's cutting.
export const muletsBox = 1150958137;

export function railCut(
 g: Geography & {railFeatures?: Track[]},
 ground: Pick<CameraGround, 'height'>,
 area = cutting
): TerrainGrid {
 const west = area === cutting,
  step = west ? 2 : 2.5;
 const {minX, minZ, width, depth} = area,
  columns = width / step + 1,
  rows = depth / step + 1;
 const heights: number[] = [],
  caille = g.roads.find(r => r.id === 36136125)!.points;
 const pieces =
  g.railFeatures
   ?.filter(t =>
    west
     ? t.id === 32115122 || t.id === 37214846
     : t.id === 1222936422 || t.points.some(([x, z]) => x > minX && x < 1750 && z > minZ && z < minZ + depth)
   )
   .flatMap(({points, id}) => points.slice(1).map(([a, b], k) => [...points[k], a, b, id])) ?? [];
 for (let i = 0, near = pieces; i < rows * columns; i++) {
  const x = minX + step * (i % columns),
   z = minZ + step * ((i / columns) | 0),
   h = ground.height(x, z);
  // Once per row, keep the track pieces beside it.
  if (x === minX) near = pieces.filter(([, v, , b]) => z >= Math.min(v, b) - 10 && z <= Math.max(v, b) + 10);
  let distance = 10,
   branch = false;
  for (const [u, v, p, q, id] of near) {
   const dx = p - u,
    dz = q - v;
   if (x < Math.min(u, p) - 10 || x > Math.max(u, p) + 10) continue;
   const a = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
   const lower = [1222936422, 32479117, muletsBox, 35567625].includes(id);
   const d = Math.hypot(x - u - a * dx, z - v - a * dz) - (lower && x < 1700 ? 1.5 : 0);
   if (d < distance) {
    distance = d;
    branch = lower;
   }
  }
  // Station reference levels are 475.09 and 475.66 m LN02. Leave
  // the tunnel crown intact beyond the mapped southwest portal.
  const edge = Math.min(x - minX, minX + width - x, z - minZ, minZ + depth - z);
  // Leave a bench behind the retaining faces so triangles between
  // samples cannot break through the masonry at the toe of the wall.
  const widening = Math.min(1, Math.max(0, (75 - Math.abs(x - 1895)) / 24));
  // Chemin de la Caille runs five to twelve metres from the tracks, on the
  // wall above them. Keep its ground, and more of it at the upper bend.
  const street = west ? gradeLine(caille, x, z, 9)[0] : 9;
  // Leave room for one sloping grid triangle behind the wing walls
  // without lowering the terrace carrying Chemin de la Caille.
  const toe = z >= 120 && z <= 144 && street > 5.5 ? 4.4 : 2.8;
  const weight = west
   ? Math.min(
      (7.5 - distance) / 2.5,
      (z - 116) / 4,
      edge / 3,
      Math.max((street - Math.max(4, 5.6 - (z - 150) / 30)) / 1.4, (toe - distance) * 2)
     )
   : Math.min(
      branch && x > 1700 ? (4.8 + widening * 1.65 - distance) / 1.5 : (6 - distance) / 2.5,
      edge / 20,
      branch ? 1 : (1750 - x) / 50
     );
  // The Bern line descends separately under the two road decks.
  const profile = west
   ? 46.1 + 0.002 * (z - 120) - 1.5 * Math.max(0, Math.min(1, (212 - z) / 85))
   : branch
     ? 35.5 + Math.max(0.034 * (1895 - x), 0.016 * (x - 1895))
     : 48.5;
  // Lower lane of Chemin des Mulets, approaching the eastern bridge.
  const bank = west ? h : muletsLane(x, z, rimHeight(x, z, h));
  const lane = x >= 2085 && x < 2110 && z <= -1402.5 && Math.abs(z + 1405 - 0.26 * (x - 2105)) < 6;
  heights.push(429 + (lane ? 31.13 - 0.084 * (x - 2105) : bank + Math.max(0, Math.min(1, weight)) * (profile - bank)));
 }
 return {...area, columns, rows, heights};
}

// The six modelled tracks are straight for 210 m. Clip the through ways
// there, easing out to the mapped fan before its first switch node.
// Preserve distinct OSM ways even when two switches share an endpoint.
export function approaches(tracks: Track[]) {
 const west = [32113640, 35567917, 1219093734, 1219093733, 49695772, 32113634];
 const east = [1219093726, 1219093727, 32113628, 33828813, 1219093732, 1219093731];
 return tracks.flatMap(t => {
  const side = west.includes(t.id) ? -1 : 1,
   index = (side < 0 ? west : east).indexOf(t.id);
  if (index < 0) return [t];
  const p = t.points.filter(([x, z]) => side * along(x, z) > 105);
  if (!p.length) return [];
  if (side * along(p[0][0], p[0][1]) > side * along(p.at(-1)![0], p.at(-1)![1])) p.reverse();
  const v = platformAxes[index],
   end = p.findIndex(([x, z]) => side * along(x, z) > 123);
  p.splice(0, end < 0 ? p.length - 1 : end);
  const [x, z] = p[0],
   l = side * along(x, z) - 105,
   w = across(x, z);
  const points = [at(side * 105, v)];
  const count = Math.max(6, Math.ceil(l));
  for (let i = 1; i < count; i++) {
   const q = i / count;
   points.push(at(side * (105 + q * l), v + (w - v) * q * q * (2 - q)));
  }
  return [{...t, points: points.concat(p)}];
 });
}

// Join degree-two OSM endpoints before computing mitres and sleeper phase.
// Leave turnouts separate so a branch cannot pull the main line sideways.
function routes(tracks: Track[]) {
 // A siding can meet an interior OSM node. Split there first so the
 // junction shares its grade instead of tripping the parallel-bed guard.
 const joints = new Set(tracks.flatMap(t => [String(t.points[0]), String(t.points.at(-1))]));
 tracks = tracks.flatMap(t => {
  const pieces: Track[] = [];
  let start = 0;
  for (let i = 1; i < t.points.length; i++)
   if (i === t.points.length - 1 || joints.has(String(t.points[i]))) {
    pieces.push({...t, points: t.points.slice(start, i + 1)});
    start = i;
   }
  return pieces;
 });
 const ends = new Map<string, Track[]>(),
  remaining = new Set(tracks);
 for (const t of tracks)
  for (const p of [t.points[0], t.points.at(-1)!]) {
   const key = String(p);
   ends.set(key, [...(ends.get(key) ?? []), t]);
  }
 const lines: number[][][] = [];
 for (const t of remaining) {
  remaining.delete(t);
  const line = t.points.slice();
  for (let side = 0; side < 2; side++) {
   line.reverse();
   while (true) {
    const key = String(line.at(-1)),
     options = ends.get(key)!;
    const next = options.length === 2 && options.find(r => remaining.has(r));
    if (!next) break;
    remaining.delete(next);
    const p = next.points.slice();
    if (String(p[0]) !== key) p.reverse();
    line.push(...p.slice(1));
   }
  }
  lines.push(line);
 }
 return lines;
}

// Local metre coordinates from geography.json. Widths and clearance margins
// are inferred. Index streets and already accepted beds in 32 m cells.
export function clearance() {
 const cells = new Map<number, number[][]>();
 const key = (x: number, z: number) => Math.floor(x / 32) * 1024 + Math.floor(z / 32);
 function add(a: number[], b: number[], radius: number) {
  const dx = b[0] - a[0],
   dz = b[1] - a[1],
   l = dx * dx + dz * dz;
  if (!l) return;
  const segment = [a[0], a[1], dx, dz, l, radius * radius];
  const east = Math.floor((Math.max(a[0], b[0]) + radius) / 32),
   north = Math.floor((Math.min(a[1], b[1]) - radius) / 32),
   south = Math.floor((Math.max(a[1], b[1]) + radius) / 32);
  for (let i = Math.floor((Math.min(a[0], b[0]) - radius) / 32); i <= east; i++)
   for (let j = north; j <= south; j++) {
    const k = i * 1024 + j,
     cell = cells.get(k);
    if (cell) cell.push(segment);
    else cells.set(k, [segment]);
   }
 }
 function blocked(x: number, z: number) {
  return cells.get(key(x, z))?.some(([a, b, dx, dz, l, r]) => {
   const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l));
   return (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < r;
  });
 }
 return {add, blocked};
}

export function railBeds(
 g: Geography & {railFeatures?: Track[]},
 ground: Pick<CameraGround, 'height'>,
 batch: Batch | null,
 offsets: (p: number[][], w: number) => number[][],
 span?: Span,
 supportedBed?: (x: number, z: number) => boolean
) {
 const {add, blocked} = clearance(),
  tile = g.terrain,
  deurres = openPassage(g, 58442143);
 for (const {kind, points, tunnel, bridge, id} of g.roads) {
  if (tagged(tunnel) || tagged(bridge)) continue;
  // Pedestrian crossing at Les Deurres. The street stops before the
  // running rails, only the walking link continues across the track.
  if (id === 85262926) continue;
  // The eastern path terminates 2.33 m from the track, leaving room
  // for its half-metre end cap beside the ballast. The yard footpath
  // 1314736903 passes 2.98 m from the axis, outside a 2.9 m envelope.
  const radius =
   id === 44115980
    ? 3.7
    : id === 119830283
      ? 2.3
      : id === 1314736903
        ? 2.9
        : /foot|steps|path|pedestrian/.test(kind)
          ? 3
          : /primary|secondary|tertiary|motorway/.test(kind)
            ? 7
            : kind === 'residential'
              ? 4.55
              : 5;
  for (let i = 1; i < points.length; i++) add(points[i - 1], points[i], radius);
 }
 // The extract omits covered tags. These four ways intersect surveyed
 // swissBUILDINGS3D roof triangles at their centreline (1 m sampling).
 // Approximate minimum rail levels from the adjoining banks and the
 // roads below. Only build reviewed spans, never infer a deck from layer.
 const levels = new Map([
  [26253735, 49.45],
  [35434221, 49.45],
  [35434223, 49.45],
  [49689312, 49.85],
  [49689313, 49.85],
  [49689314, 49.85],
  [43805002, 46.2],
  [43805004, 46.2],
  [32479116, 39.5],
  [37300262, 32.2],
  [37300268, 53.8],
  [37300270, 53.8],
  [49771175, 29.3],
  [1150954568, 46.6],
  [1150954570, 46.6],
  [1150954583, 53.3],
  [1150954585, 53.3]
 ]);
 const bridges = new Map<string, number>(),
  abutments = new Set<string>();
 const clipped = (g.railFeatures ?? []).map(t =>
  t.id === 33900009 ? {...t, points: [[2990, champAxis(2990)], t.points.at(-1)!]} : t
 );
 const tracks = clipped.filter(t => {
  if (t.points.length < 2) return false;
  if (t.id === muletsBox || t.id === 33900009 || t.id === 24515110 || railBores.some(b => b.ways.includes(t.id)))
   return true;
  if (tagged(t.tunnel) || tagged(t.covered)) return false;
  if (tagged(t.bridge)) {
   if (t.id === 32030604 || t.id === 37214847) {
    // The authored three-arch viaduct already carries both tracks.
    abutments.add(String(t.points[0]));
    abutments.add(String(t.points.at(-1)));
   }
   const h = levels.get(t.id);
   if (!h) return false;
   for (let i = 1; i < t.points.length; i++) {
    bridges.set(t.points[i - 1] + ';' + t.points[i], h);
    bridges.set(t.points[i] + ';' + t.points[i - 1], h);
   }
   return true;
  }
  return !tagged(t.layer) && ![35567691, 339995837, 683905515, 683905516].includes(t.id);
 });
 const lines = routes(approaches(tracks))
  .map(p => {
   const d = [0];
   for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
   return {p, d, length: d.at(-1)!};
  })
  .sort((a, b) => b.length - a.length);
 const beds = clearance(),
  nodes = new Map<string, number>();
 for (const {p} of lines)
  for (const end of [p[0], p.at(-1)!]) nodes.set(String(end), (nodes.get(String(end)) ?? 0) + 1);
 const runs: Section[][] = [];
 for (const {p, d} of lines) {
  const normal = offsets(p, 1.78);
  const spans: {start: number; end: number; h: number}[] = [];
  for (let i = 1; i < p.length; i++) {
   const h = bridges.get(p[i - 1] + ';' + p[i]);
   if (h) spans.push({start: d[i - 1], end: d[i], h});
  }
  const switchEnds = nodes.get(String(p[0]))! > 1 || nodes.get(String(p.at(-1)))! > 1;
  let run: Section[] = [];
  function flush() {
   if (run.length > 1) {
    const first = run[0],
     last = run.at(-1)!,
     distance = last.d - first.d;
    // Reject sustained cliffs. Short dips and banks can instead be
    // supported on an embankment, without following the road below.
    if (
     run.some(s => s.fan || s.deck) ||
     ((distance >= 15 || switchEnds) &&
      Math.abs(first.y - last.y) < 0.09 * distance &&
      run.some(s => Math.abs(s.left - s.right) < 0.8))
    ) {
     runs.push(run);
     for (let i = 1; i < run.length; i++) beds.add([run[i - 1].x, run[i - 1].z], [run[i].x, run[i].z], 3.12);
    }
   }
   run = [];
  }
  for (let i = 1; i < p.length; i++) {
   // Sample the crest beside Rue des Cèdres at metre intervals.
   const crest = Math.abs(p[i][0] - 2010) < 75 && Math.abs(p[i][1] + 1428) < 50;
   const length = d[i] - d[i - 1];
   const inset = g.districts?.some(
    t =>
     p[i][0] > t.minX - length &&
     p[i][0] < t.minX + t.width + length &&
     p[i][1] > t.minZ - length &&
     p[i][1] < t.minZ + t.depth + length
   );
   const steps = Math.ceil(length / (crest ? 1 : inset ? 1.5 : 3));
   for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
    const t = j / steps;
    const mix = (a: number[][], k: number) => a[i - 1][k] * (1 - t) + a[i][k] * t;
    const x = mix(p, 0),
     z = mix(p, 1),
     nx = mix(normal, 0),
     nz = mix(normal, 1);
    const u = x - tile.minX,
     v = z - tile.minZ;
    const station = Math.abs(along(x, z)),
     vStation = across(x, z);
    const distance = d[i - 1] + length * t;
    const bore = railFloor(x, z);
    if (bore) {
     run.push({x, z, d: distance, nx, nz, left: bore.y - 0.12, right: bore.y - 0.12, ...bore});
     continue;
    }
    if (station >= 105 - 1e-6 && station <= 248 && vStation < -3 && vStation > -44) {
     const left = ground.height(x + nx, z + nz),
      right = ground.height(x - nx, z - nz);
     // Share one grade across switches. The western ramp falls several
     // metres below the railway, so carry the bed on retaining faces.
     const y = 50.436 + (station - 105) * (along(x, z) < 0 ? -0.001 : 0.0013);
     run.push({x, z, d: distance, nx, nz, left, right, y, fan: true});
     continue;
    }
    const deck = spans.find(b => distance >= b.start - 1e-6 && distance <= b.end + 1e-6);
    // Continue under the short eastern road overpass and up to the
    // north portal of the Vauseyon tunnel beside its surface footpath.
    const grise = Math.abs(x + 1405) < 18 && Math.abs(z - 448) < 14;
    const yard = yardCut(x, z);
    const approach =
     grise ||
     yard ||
     deck ||
     spans.some(b => distance >= b.start - 9 && distance <= b.end + 9) ||
     (Math.abs(x - 1895) < 12 && Math.abs(z + 1331) < 7) ||
     (Math.abs(x + 976) < 5 && Math.abs(z - 69) < 5);
    // Keep the authored Gare bed, platforms and approaches clear.
    if (
     Math.min(u, v, tile.width - u, tile.depth - v) < 3 ||
     (station < 105 && Math.abs(vStation + 26) < 28) ||
     (!approach && blocked(x, z))
    ) {
     flush();
     continue;
    }
    const left = ground.height(x + nx, z + nz),
     right = ground.height(x - nx, z - nz);
    const y = ground.height(x, z),
     previous = run.at(-1);
    if (!approach && (Math.min(left, right, y) < 1 || (!switchEnds && beds.blocked(x, z)))) {
     flush();
     continue;
    }
    if (previous && !approach && blocked((x + previous.x) / 2, (z + previous.z) / 2)) flush();
    // Fit the gauge, not the downhill shoulder. Check the middle of
    // each chord as well, where it can cross a terrain triangle edge.
    const floor = (a: number, b: number) =>
     Math.max(
      ground.height(a, b),
      ground.height(a + 0.76 * nx, b + 0.76 * nz),
      ground.height(a - 0.76 * nx, b - 0.76 * nz)
     );
    let level = Math.max(floor(x, z) + 0.12, deck?.h ?? 0, grise ? 47.27 : yard ? 50.36 : 0);
    if ((j === 0 && abutments.has(String(p[i - 1]))) || (j === steps && abutments.has(String(p[i])))) level = 46.995;
    if (previous && previous.shade === undefined && run.length) {
     const mid = floor((x + previous.x) / 2, (z + previous.z) / 2) + 0.095;
     const lift = Math.max(0, mid - (previous.y + level) / 2);
     if (!previous.fan) previous.y += lift;
     level += lift;
    }
    const flat = !crest && Math.abs(left - right) < 0.01 && Math.abs(left - y) < 0.01;
    run.push({x, z, nx, nz, left, right, d: distance, y: level, flat, deck: !!deck});
   }
  }
  flush();
 }

 // The smallest supporting profile with a bounded grade is the upper
 // envelope of cones from the sampled heights. Two linear scans suffice
 // on each path. Share levels at mapped turnout nodes between passes.
 const junction = new Map<string, number>();
 const key = (s: Section) => s.x.toFixed(3) + ',' + s.z.toFixed(3);
 for (let pass = 0; pass < 3; pass++)
  for (const run of runs) {
   for (let side = 0; side < 2; side++) {
    run.reverse();
    const first = run[0];
    first.y = Math.max(first.y, junction.get(key(first)) ?? 0);
    for (let i = 1; i < run.length; i++) {
     const a = run[i - 1],
      b = run[i];
     b.y = Math.max(b.y, a.y - 0.034 * Math.abs(b.d - a.d));
    }
    const last = run.at(-1)!;
    junction.set(key(last), Math.max(last.y, junction.get(key(last)) ?? 0));
   }
  }
 if (!batch) {
  for (const run of runs) for (let i = 1; i < run.length; i++) span?.(run[i - 1], run[i]);
  return;
 }
 const {positions, indices, colors, edges} = batch;
 // Keep all samples for the wire and train path. On a straight, evenly
 // graded bore the bed and its texture coordinates interpolate exactly.
 function linear(a: Section, b: Section, c: Section) {
  if (b.shade === undefined || a.shade !== b.shade || c.shade !== b.shade) return false;
  if (a.x === 2990 || c.x === 2990 || c.d === a.d) return false; // skew boundary ring
  const t = (b.d - a.d) / (c.d - a.d);
  for (const k of ['x', 'z', 'y', 'nx', 'nz', 'left', 'right'] as const)
   if (Math.abs(a[k] + t * (c[k] - a[k]) - b[k]) > 1e-7) return false;
  return true;
 }
 for (const run of runs) {
  const compact = run.every(s => s.flat && !s.deck && Math.abs(s.y - s.left - 0.12) < 0.01);
  let last = 0;
  for (let i = 0; i < run.length; i++) {
   if (i) span?.(run[i - 1], run[i]);
   if (i && i + 1 < run.length && linear(run[i - 1], run[i], run[i + 1])) continue;
   const row = run[i],
    {x, z, nx, nz, left, right, d, y} = row,
    k = positions.length / 3;
   const vertex = (s: number, h: number) => {
    if (x === 2990 && z === champAxis(x)) positions.push(x, h, z + (s * 1.78 ** 2) / nz);
    else positions.push(x + nx * s, h, z + nz * s);
    const retaining = row.deck || y - h > 0.55;
    colors.push(
     compact ? Math.min(1, (d - run[0].d) / 6, (run.at(-1)!.d - d) / 6) : 1,
     retaining ? 1 : 0,
     row.shade ?? 0
    );
    edges.push(31.78 - s * 1.78, d);
   };
   // The shoulders above the two Boine cuts rest on the common deck.
   // Do not hang a vertical skirt through either opening.
   const supported =
    row.deck ||
    supportedBed?.(x, z) ||
    yardCut(x, z) ||
    (Math.abs(x - 2343) < 14 && Math.abs(z + 1708) < 13) ||
    (Math.abs(x + 1405) < 14 && Math.abs(z - 448) < 12) ||
    (x > 325 && x < 373 && z < -605 && z > -650) ||
    (x > 99 && x < 123 && z < -494 && z > -524) ||
    (x > 29 && x < 91 && z < -458 && z > -493) ||
    (x > -14 && x < 5 && z > -445 && z < -430) ||
    (deurres && Math.abs(x + 2243.4) < 2 && Math.abs(z - 537) < 2);
   vertex(1, supported ? y - 0.05 : left + 0.065);
   if (!compact) {
    vertex(0.76, y);
    vertex(-0.76, y);
   }
   vertex(-1, supported ? y - 0.05 : right + 0.065);
   if (i) {
    for (let a = last, b = k; a < k - 1; a++, b++) indices.push(a, a + 1, b, b, a + 1, b + 1);
   }
   last = k;
  }
 }
}
