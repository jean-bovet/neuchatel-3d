import {banks, heading, length, rise, start} from './ecluseLine.ts';

// The Écluse–Plan funicular. Distances d are in plan from the buffer at
// Écluse. See docs/places/ecluse-plan.md.
export {length};
let height = 0;
const levels = rise.map(step => (height += step) / 100);

/** The head of the rail, d metres up the line and `aside` metres east of it. */
export function place(d: number, aside = 0) {
 const u = Math.max(0, Math.min(levels.length - 1.001, d / 4)),
  i = Math.floor(u);
 return {
  x: start[0] + heading[0] * d - heading[1] * aside,
  y: levels[i] + (u - i) * (levels[i + 1] - levels[i]),
  z: start[1] + heading[1] * d + heading[0] * aside
 };
}
export const slope = (d: number) => (place(d + 2).y - place(d - 2).y) / 4;

// Three cuttings in the model's 4 m ground: the rows of ground they replace,
// from south to north, and where their tunnel mouths stand (none where the
// track meets the ground). Three mouths are moved onto a row of the ground:
// by 2.4 m at Écluse, where the 4 m ground turns the rock face into a
// slope, by 0.6 m at Boine and by 0.1 m at Côte.
export const cuttings = [
 {south: -346, north: -358, from: -1, to: 17.92},
 {south: -458, north: -514, from: 117.92, to: 172.5},
 {south: -594, north: -714, from: 253.92, to: 999}
];
export const west = -102,
 east = -94;
/** A square of the 4 m ground that a cutting replaces. */
export const ecluseCut = (x: number, z: number) =>
 (x === west || x === west + 4) && cuttings.some(c => z >= c.north && z < c.south);

/** Where the car stands at Boine and at Côte: both platforms are on the east side. */
export const platforms = [131, 259];
/** From the track to the west (-1) or east (1) wall. The bed widens for the turnout below the loop and for each platform. */
export const half = (d: number, side: number) =>
 side > 0 && platforms.some(p => Math.abs(d - p) < 6.5)
  ? 3.6
  : 1.6 + 0.6 * Math.max(0, Math.min(1, (d - 156) / 7)) * (d < 180 ? 1 : 0);

/** The top of the west (-1) or east (1) bank of a cutting, three metres from the track. */
export function bank(d: number, side: number) {
 const row = banks.filter(b => b[0] <= d + 3).pop() ?? banks[0],
  u = Math.max(0, Math.min((row.length - 3) / 2 - 0.001, (d - row[0]) / 4)),
  i = Math.floor(u),
  k = 1 + 2 * i + (side > 0 ? 1 : 0);
 return (row[k] + (u - i) * (row[k + 2] - row[k])) / 10;
}

// Under the Petit-Catéchisme bridge and at the covered end of each cutting,
// the ground between the two edges is one straight line. Where the track
// meets the ground, at Écluse and at Plan, the ground takes its level, and
// inside the Plan station it stays under the rail.
export function ecluseGrade(t: {minX: number; minZ: number; columns: number; heights: number[]}) {
 const at = (x: number, z: number) => ((z - t.minZ) / 4) * t.columns + (x - t.minX) / 4;
 const level = (x: number, z: number, h: number) => {
  t.heights[at(x, z)] = 429 + h;
 };
 const span = (z: number) => level(-98, z, (t.heights[at(west, z)] + t.heights[at(east, z)]) / 2 - 429);
 // Also the row in front of the loop tunnel: Chemin de la Boine lies on the
 // ground and would sag into the mouth.
 for (const z of [-358, -458, -510, -514, -594, -666, -670, -674]) span(z);
 for (const z of [-346, -714, -718, -722, -726]) {
  const bed = place(start[1] - z).y - 0.2 - (z < -714 ? 0.3 : 0);
  for (const x of [west, -98, east]) if (z >= -714 || t.heights[at(x, z)] - 429 > bed) level(x, z, bed);
 }
}

// The two cars hang on one cable: when one is s metres from the lower
// station, the other is as far from the upper one. So one stops at Boine
// while the other stops at Côte. Each keeps its own side of the loop, which
// lies in the tunnel between those two halts.
export const halts = [8, 131, 259, 382];
const speed = 4, // Published. The two seconds to reach it are illustrative, as are the waits.
 gain = 2,
 wait = [20, 10, 10, 20];
const legs = halts.slice(1).map((h, i) => h - halts[i]),
 run = legs.map(l => l / speed + gain);
export const trip = run.reduce((a, b, i) => a + b + wait[i + 1], 0);
/** Where both cars are, as distances in plan, after so many seconds. */
export function carDistances(seconds: number) {
 const t = ((seconds % (2 * trip)) + 2 * trip) % (2 * trip),
  down = t >= trip;
 let u = down ? t - trip : t,
  s = legs.reduce((a, b) => a + b);
 for (let i = 0; i < legs.length; i++) {
  if (u < run[i] + wait[i + 1]) {
   const v = Math.min(u, run[i]);
   const moved =
    v < gain
     ? (speed * v * v) / (2 * gain)
     : v > run[i] - gain
       ? legs[i] - (speed * (run[i] - v) ** 2) / (2 * gain)
       : speed * (v - gain / 2);
   s = legs.slice(0, i).reduce((a, b) => a + b, 0) + moved;
   break;
  }
  u -= run[i] + wait[i + 1];
 }
 const first = halts[0] + (down ? halts[3] - halts[0] - s : s);
 return [first, halts[0] + halts[3] - first];
}
/** How far each car runs from the line: the first to the west, the second to the east. */
export const loopSide = (d: number) => (d > 157 && d < 229 ? 1.9 * Math.sin((Math.PI * (d - 157)) / 72) ** 2 : 0);
