import * as T from 'three';
import type {Geography} from '../data/geography';
import {type Kit, type P, type XY, iron, glass} from './shared/kit';
import {front} from './shared/craft';
import {registerLamp} from '../rendering/cityLight';
import {treeRandom} from '../ground/planting';

// Quays of the port, read from SWISSIMAGE (2023) in the viewer's LV95
// frame. The lane beside the water lies three metres below the street. The
// four-metre terrain grid turns that wall into one long slope, so level the
// ground under both and draw the quay itself. Levels and fittings are
// interpreted from the survey grid and the city's aerial photograph.
const concrete = 0xa9a59b,
 slab = 0x756f62,
 rubble = 0x8f897c,
 timber = 0x6d5a48,
 lane = 1.75,
 street = 4.93;

// Reference point, inland offset per metre, surface level.
type Station = [number, number, number, number, number];
const D: XY = [0.5524, 0.8335],
 N: XY = [0.8335, -0.5524];
const corner: XY = [424.1, -95.2];
/** The straight east quay: metres along it from the north corner, then inland. */
const at = (u: number, d: number): XY => [corner[0] + D[0] * u + N[0] * d, corner[1] + D[1] * u + N[1] * d];
const quay: Station[] = [
 [400.9, -84.1, -0.55, -0.835, lane],
 [408.6, -92.1, -0.55, -0.835, lane],
 [416, -97.1, -0.55, -0.835, lane],
 [420.2, -98.2, 0.18, -1.2, lane],
 [...corner, ...N, lane],
 [...at(80, 0), ...N, lane],
 [...at(92.1, 0), ...N, 2.42]
];
const walk: Station[] = [
 [588.6, -90.3, 0.45, -0.89, 3.75],
 [592.1, -89.3, 0.72, -0.69, 3.1],
 [604, -75.9, 0.748, -0.663, 2.05],
 [630.2, -46.4, 0.748, -0.663, 2],
 [657.4, -16.2, 0.76, -0.65, 2],
 [660.3, -9.4, 0.96, -0.28, 2.7]
];
// The west quay, from the jetty back to the carousel corner. Same two levels.
const west: Station[] = [
 [97, 1.9],
 [82, 1.9],
 [60, 1.9],
 [0, 1.9],
 [-5, 2.1],
 [-15, 3.9]
].map(([u, y]) => [296.1 + 0.5609 * u, -8.9 + 0.8279 * u, -0.8279, 0.5609, y]);
const edge = (s: Station, d: number, y: number): P => [s[0] + s[2] * d, y, s[1] + s[3] * d];

// A ribbon between two lines of points, in the permanent paving batch.
function ribbon(k: Kit, a: P[], b: P[], color: number, kind: 'solid' | 'asphalt' = 'solid') {
 const points: number[] = [],
  index: number[] = [];
 a.forEach((p, i) => {
  points.push(...p, ...b[i]);
  const n = 2 * i;
  if (i) index.push(n - 2, n - 1, n, n - 1, n + 1, n);
 });
 const g = new T.BufferGeometry().setIndex(index);
 g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
 g.computeVertexNormals();
 k.pavement.add(g, [0, 0, 0], color, kind);
}

// Distance inland and the lane level at a point, or nothing outside the quay.
function across(path: Station[], x: number, z: number) {
 for (let i = 1; i < path.length; i++) {
  const [a, b, , , h] = path[i - 1],
   [c, d, , , v] = path[i];
  const L = Math.hypot(c - a, d - b),
   t = ((x - a) * (c - a) + (z - b) * (d - b)) / (L * L),
   away = ((x - a) * (d - b) - (z - b) * (c - a)) / L;
  if (t >= -0.05 && t <= 1.05 && away > -1 && away < 24) return [away, h + (v - h) * t, i];
 }
}
export function gradePort(g: Geography) {
 // The mapped lanes lie on these quays. Draw them here, not on the slope.
 for (const id of [26699850]) g.surfaceAreaIds?.add(id);
 const t = g.coreTerrain!;
 for (let i = 0; i < t.heights.length; i++) {
  const x = t.minX + ((i % t.columns) * t.width) / (t.columns - 1),
   z = t.minZ + (Math.floor(i / t.columns) * t.depth) / (t.rows - 1);
  if (x < 270 || x > 680 || z < -125 || z > 75 || t.waterMask?.[i]) continue;
  const lower = (y: number) => (t.heights[i] = Math.min(t.heights[i], 429 + y));
  const town = x < 350 && across(west, x, z);
  if (town && town[0] < 16.4) lower(town[0] < 4.5 ? -0.7 : town[1] - 0.45);
  if (z > 0 || x < 400) continue;
  // Under the return stair and the level turn between the cabin rows.
  if (x >= 414 && x <= 430 && z >= (x < 426 ? -106 : -110) && z <= -102) lower(x === 418 ? 0.6 : 1.3);
  const low = across(quay, x, z),
   east = across(walk, x, z);
  // Leave the bank behind the return alone outside the turn above.
  if (
   low &&
   x < 500 &&
   (low[2] >= 5 || low[0] <= 8) &&
   low[0] < (D[0] * (x - corner[0]) + D[1] * (z - corner[1]) > 80 ? 27 : 17.7)
  )
   lower(low[0] < 7 ? -0.7 : low[1] - 0.45);
  else if (east && x > 580 && east[0] < 11) lower(east[0] < 5 ? -0.7 : east[1] - 0.4);
 }
}

function railing(k: Kit, a: XY, b: XY, y: number, z = 0) {
 front(k, a, b, L => {
  for (const h of [0.5, 1]) k.box([L / 2, y + h, z], [L, 0.055, 0.055], iron);
  k.fine(f => {
   const n = Math.ceil(L / 1.9);
   for (let i = 0; i <= n; i++) f.box([(i * L) / n, y + 0.5, z], [0.05, 1, 0.05], iron);
  });
 });
}

/** Paving, walls and slopes that every device keeps at any distance. */
export function portEastGround(k: Kit) {
 const line = (path: Station[], d: number | number[], y: number | ((s: Station) => number)) =>
  path.map((s, i) => edge(s, typeof d === 'number' ? d : d[i], typeof y === 'number' ? y : y(s)));
 const level = (s: Station) => s[4];
 // Weed below the water, a stone apron, its kerb, then the lane.
 ribbon(k, line(quay, -0.3, -0.75), line(quay, 0.65, -0.18), 0x464b39);
 ribbon(
  k,
  line(quay, 0.65, -0.18),
  line(quay, 5.4, s => s[4] - 0.12),
  slab
 );
 ribbon(
  k,
  line(quay, 5.4, s => s[4] - 0.12),
  line(quay, 5.8, level),
  concrete
 );
 const back = line(quay, [9.9, 9.9, 9.9, 9.5, 13.1, 13.1, 13.1], level);
 back[3] = [427.3, lane, -112.8];
 ribbon(k, line(quay, 5.8, level), back, 0x85857f, 'asphalt');
 // Retaining wall and the street above it, up to the hotel shelter.
 // The north return falls towards the last cabin. Its upper pavement
 // bridges the bank as far as the kerb, leaving the crossing exposed.
 const cap = street + 0.18;
 const wall: Station[] = [
  [418.05, -93.28, -0.45, -0.9, 4.25],
  [433.15, -101.1, -0.45, -0.9, cap],
  [416.5, -105.4, 0.83, -0.57, cap],
  [...corner, ...N, cap],
  [...at(83, 0), ...N, cap]
 ];
 ribbon(k, line(wall, 13, 1), line(wall, 13, level), rubble);
 ribbon(k, line(wall, 12.88, level), line(wall, 13.4, level), concrete);
 ribbon(
  k,
  line(wall, 13.35, s => s[4] - 0.16),
  line(wall, [16, 17, 18, 24.5, 24.5], s => (s === wall[0] ? 2.45 : s === wall[1] ? 4.45 : street)),
  0x8b8a84,
  'asphalt'
 );
 ribbon(k, line(west, 0, -0.8), line(west, 0, level), rubble);
 ribbon(
  k,
  line(west, -0.1, s => s[4] + 0.03),
  line(west, 0.7, s => s[4] + 0.03),
  concrete
 );
 ribbon(k, line(west, 0.65, level), line(west, 13.1, level), 0x85857f, 'asphalt');
 const rise = (s: Station) => (s === west[0] ? 1.9 : s === west[1] ? 3.6 : street);
 ribbon(
  k,
  line(west, 13, 1),
  line(west, 13, s => rise(s) + 0.16),
  rubble
 );
 ribbon(
  k,
  line(west, 12.9, s => rise(s) + 0.16),
  line(west, 13.4, s => rise(s) + 0.16),
  concrete
 );
 ribbon(k, line(west.slice(2), 13.35, street), line(west.slice(2), 20.5, street - 0.02), 0x9b9a93, 'asphalt');
 // Forecourt between the lane, the hotel and the two jetties.
 const court: XY[] = [
  [472.6, -8.5],
  [473, -14.2],
  [475, -18.4],
  at(84, 12.9),
  [483.8, -40.9],
  [494.3, -25.6],
  [499.8, -29.6],
  [503.6, -20.6],
  [487.5, -9.9],
  [475, 5],
  [470.5, 9],
  [465.5, 9],
  [467, 0]
 ];
 const shape = new T.Shape(court.map(([x, z]) => new T.Vector2(x, -z)));
 k.pavement.add(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2), [0, 2.44, 0], 0x85857f, 'asphalt');
 // End of the upper street beside the hotel terrace.
 front(k.pavement, [484.4, -41.2], at(83, 12.8), L => k.pavement.box([L / 2, 2.95, -0.1], [L, 4.3, 0.4], rubble));
 for (const i of [8, 9])
  front(k.pavement, court[i], court[i - 1], L => k.pavement.box([L / 2, 0.9, 0], [L, 3.1, 0.5], rubble));
 // East basin: a low wall and one open promenade instead of a road.
 ribbon(k, line(walk, 0, -0.8), line(walk, 0, level), rubble);
 ribbon(
  k,
  line(walk, 0, s => s[4] + 0.03),
  line(walk, 0.7, s => s[4] + 0.03),
  concrete
 );
 ribbon(
  k,
  line(walk, 0.65, level),
  line(walk, 13, s => s[4] + 0.1),
  0x9b9a93,
  'asphalt'
 );
 // Slipway beside the small dock.
 const slip: P[][] = [
  [
   [565.4, 1.9, -80],
   [571.3, 1.2, -73.1],
   [577.7, -0.7, -64.4]
  ],
  [
   [572.6, 1.9, -83.6],
   [574.7, 1.2, -75.6],
   [580.6, -0.7, -66.9]
  ]
 ];
 ribbon(k, slip[0], slip[1], concrete);
}

// Colours and widths are illustrative. The rows and their gaps are measured.
const paint = [0xb5483a, 0x3d6f8e, 0xd9a441, 0x5b7f52, 0xc9c3b4, 0x71543e, 0x2f5d62, 0x503b2e, 0x293649];
const cabins = (k: Kit, a: XY, b: XY, n: number, z: number) =>
 front(k, a, b, L => {
  const w = L / n;
  for (let i = 0; i < n; i++) {
   const x = (i + 0.5) * w,
    h = 2.25 + 0.28 * ((i * 5) % 3);
   k.box([x, lane + h / 2, z], [w - 0.09, h, 2.5], paint[(i * 4) % 9]);
   k.box([x, lane + h + 0.06, z + 0.04], [w + 0.03, 0.12, 2.9], [0x656562, 0xb7b9b5, 0x82888a][i % 3]);
   if (i % 4 === 1)
    k.fine(f => {
     for (let j = -5; j <= 5; j++) f.box([x + (j * w) / 12, lane + h / 2, z + 1.25], [0.065, h, 0.04], concrete);
    });
   k.box([x + (i % 2 ? 0.45 : -0.45), lane + 0.98, z + 1.28], [0.92, 1.9, 0.07], [0xe6dfcd, 0x4a5357, 0xd8c9a2][i % 3]);
  }
 });

/** Two rows of young poplars above the wall. Planted with the city's trees, so they follow the seasons. */
export function quayPoplars(k: Kit) {
 // Estimated crown radii for the younger, columnar trees.
 for (const d of [18.2, 25.3])
  for (let i = 0; i < 10; i++) {
   const p = at(7.5 + i * 4.62, d);
   // The waterside row stands on the raised pavement, above the terrain grid.
   if (d === 18.2) k.trees.push([...p, 1.1 + treeRandom(...p)() * 0.3, 2, 0, street]);
   else k.tree(...p, 1.1, 0.3, 2);
  }
}

/** The painted cabins below the wall. */
export function quayRow(k: Kit) {
 cabins(k, at(48, 0), at(2, 0), 17, -11.7);
 cabins(k, [417.5, -98.1], [402, -87.7], 7, -8.7);
}

// The flights descend in opposite directions along the retaining walls.
function stair(k: Kit) {
 function flight(start: number, z: number, run: number) {
  const n = 19;
  for (let i = 0; i < n; i++) {
   const top = street - ((i + 1) * (street - lane)) / (n + 1),
    x = start + ((i + 0.5) * run) / n;
   k.box([x, (top + 1) / 2, z], [Math.abs(run) / n + 0.01, top - 1, 2.5], 0xb1aa9b);
  }
  const drop = street - lane;
  k.add(
   new T.BoxGeometry(Math.hypot(run, drop), 1, 0.26).rotateZ(-Math.atan2(drop, run)),
   [start + run / 2, lane + drop / 2 + 0.42, z + 1.25],
   0xd8d2c2
  );
 }
 // Approximate the return beside the last cabin from ground photographs.
 front(k, [427.3, -112.8], [412.8, -105.35], L => {
  k.box([L - 1.5, (street + 1) / 2, 1.25], [3, street - 1, 2.5], rubble);
  flight(L - 3, 1.25, -8);
 });
 front(k, at(63, 0), at(49, 0), L => {
  k.box([3, (1 + street) / 2, -11.75], [6, street - 1, 2.5], 0xb5a98f);
  flight(6, -11.75, L - 6);
  k.box([3, street + 0.45, -10.5], [6, 0.96, 0.26], 0xd8d2c2);
  for (const x of [1.75, 4.25]) {
   k.add(new T.CircleGeometry(0.68, 14, 0, Math.PI), [x, lane + 1.85, -10.46], 0x2c4a3a);
   k.box([x, lane + 0.92, -10.48], [1.36, 1.86, 0.08], 0x2c4a3a);
   k.add(new T.TorusGeometry(0.76, 0.1, 5, 14, Math.PI), [x, lane + 1.85, -10.46], 0xd8d2c2);
  }
 });
}

// Dress the surveyed shed (ID 18583115) as the slatted timber shelter.
function shelter(k: Kit) {
 front(k, [482.1, -22.7], [467.6, -43.7], L => {
  k.box([L / 2, 2.9, 0.09], [L, 2.9, 0.16], 0x2e2c2a);
  k.fine(f => {
   for (let i = 0; i < 40; i++) f.box([((i + 0.5) * L) / 40, 2.95, 0.2], [0.2, 2.6, 0.06], i % 3 ? 0x3d3732 : 0x5b5148);
  });
  for (let i = 0; i <= 8; i++) k.box([(i * L) / 8, 3.05, 1.25], [0.17, 2.7, 0.17], timber);
  k.box([L / 2, 4.42, 1.25], [L + 0.3, 0.22, 0.2], timber);
  for (let i = 0; i < 52; i++)
   k.box([((i + 0.5) * L) / 52, 4.84 + (i % 2) * 0.03, -1.6], [L / 52, 0.13, 6.4], i % 2 ? 0x83817a : 0x6d6c66);
 });
}

function apron(k: Kit) {
 // Boat rails on the apron.
 const slope = Math.atan2(lane + 0.06, 4.75);
 front(k, at(90, 0), at(0, 0), () => {
  for (const u of [5, 6.4, 21, 22.3, 29, 30.5, 36, 37.2, 42.5, 44, 50, 51.4, 57, 58.3, 74, 75.4, 86])
   k.add(new T.BoxGeometry(0.12, 0.13, 5.2).rotateX(slope), [u, 0.81, -3], 0x57544e);
  for (let u = 9; u < 90; u += 13.5) {
   const point = at(u, 6.3);
   registerLamp(...point);
   k.lamps.push(point);
   k.post([u, lane + 2.5, -6.3], 0.07, 0.05, 5, concrete, 7);
   k.box([u, lane + 5, -6.3], [0.72, 0.16, 0.32], 0x954c3d);
   k.box([u, lane + 4.91, -6.3], [0.63, 0.04, 0.28], 0xffe7bb, 'lamp');
  }
 });
 railing(k, at(83, 13.1), at(63, 13.1), street + 0.1);
 railing(k, at(49, 13.1), at(0, 13.1), street + 0.1);
}

export function portEast(k: Kit) {
 portEastGround(k);
 apron(k);
 stair(k);
 shelter(k);
 quayRow(k);
 // Grey walkway beside the slipway.
 front(k, [575.5, -64.4], [568.2, -74], L => {
  k.box([L / 2, 0.5, 0], [L, 0.35, 2.3], 0x8b9295);
  for (const x of [1, L - 1]) k.post([x, 0.5, 1.1], 0.12, 0.12, 2.2, iron, 8);
 });
 // Narrow metal strip set into the lakeside coping.
 front(k, [657.4, -16.2], [604, -75.9], L => k.box([L / 2, 2.07, -0.5], [L, 0.07, 0.1], iron));
 for (const u of [0.14, 0.38, 0.62, 0.86]) {
  const [x, z] = [598 + u * 58, -81 + u * 64];
  k.lamp(x + 1, 2.05, z - 0.9, 4.2);
 }
}

/** Terrace level, end walls and rooftop of the Hôtel Beaulac. */
export function beaulacTop(k: Kit) {
 const white = 0xebece5;
 // Restaurant terrace: white plinth, dark glazing and a thin roof.
 for (const [a, b] of [
  [
   [494.1, -25.2],
   [483.8, -40.9]
  ],
  [
   [499.6, -29],
   [494.1, -25.2]
  ],
  [
   [483.8, -40.9],
   [490.8, -44.9]
  ]
 ] as XY[][])
  front(k, a, b, L => {
   k.box([L / 2, 3.1, 0.1], [L, 3.2, 0.2], white);
   k.box([L / 2, 5.95, 0.12], [L, 2.6, 0.12], glass, 'pane');
   const n = Math.max(2, Math.round(L / 1.9));
   for (let i = 0; i <= n; i++) k.box([(i * L) / n, 5.95, 0.22], [0.11, 2.6, 0.12], 0x2e3436);
   k.box([L / 2, 7.55, 0.5], [L + 0.9, 0.5, 1.5], white);
  });
 // Rooftop terrace, in the frame of the lake front.
 front(k, [552.5, -63.5], [499.6, -28.8], L => {
  k.box([L / 2, 26.42, -10.1], [L, 0.2, 20], 0xb4b1a7);
  k.box([8.8, 26.55, -9.5], [16.5, 0.1, 17.5], 0x8a6f57);
  k.box([36, 26.55, -3], [38, 0.1, 5], 0x8a6f57);
  k.box([56, 26.55, -9.5], [12, 0.1, 17.5], 0x8a6f57);
  k.box([40, 27.8, -14.6], [17, 2.6, 5.4], 0xc6c3ba);
  for (const [x, z, w] of [
   [26, -8.6, 25],
   [38, -11.4, 25],
   [45, -6.9, 19]
  ])
   k.add(
    new T.CylinderGeometry(1, 1, w, 12, 1, true, 0, Math.PI)
     .rotateZ(Math.PI / 2)
     .rotateX(-Math.PI / 2)
     .scale(1, 1.5, 3),
    [x, 27.4, z],
    0xc9c0ae
   );
  for (const x of [4, 7.4, 10.8, 14.2, 24, 27.4, 30.8, 34.2]) {
   k.box([x, 28.75, -2], [3.1, 0.12, 2.5], 0xf5f3ec);
   k.post([x, 27.6, -2], 0.05, 0.05, 2.2, white, 5);
  }
  for (const z of [-0.1, -20]) k.box([L / 2, 27.05, z], [L, 1.1, 0.06], 0x9fb4ba);
  for (const x of [0.1, L - 0.1]) k.box([x, 27.05, -10], [0.06, 1.1, 20], 0x9fb4ba);
 });
}
