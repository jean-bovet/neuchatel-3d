import type {Passage} from './passages';
import * as T from 'three';
import {unit} from '../ground/streetGrades.ts';
import {tunnelMesh} from './tunnelMesh.ts';
import type {CameraGround} from '../ground/cameraGround';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// Nid-du-Crô: the motorway runs under the roundabout of Route des Falaises
// in a trench with upright walls, covered for about 27 m (OSM 40388444,
// 40388446 and 1394048674, © OpenStreetMap contributors). The 2 m survey
// gives the floor, the walls and the plateau. The headwalls, their openings
// and the lining between them are interpreted. The mapped roundabout and its
// northern arm overlap the mapped motorway by up to 2.4 m, so the northern
// headwall stands about 3 m north of the surveyed edge, in front of both,
// and its slab covers the overlap.
// The patch of fine ground around both ends, on the 20 m squares.
export const falaisesPatch = {minX: 2090, minZ: -1010, width: 60, depth: 60, columns: 64, rows: 64};
const step = falaisesPatch.depth / (falaisesPatch.rows - 1);
const row = (j: number) => falaisesPatch.minZ + j * step;
const column = (i: number) => falaisesPatch.minX + i * step;
// Each end: the last row of the floor (behind the mapped end of the lanes),
// the side of the open trench, the floor there, its fall along the trench,
// and how far in front of that row the headwall stands.
const ends = [
 {z: row(41), sign: 1, floor: 2.62, fall: -0.0118, front: 2.05},
 {z: row(17), sign: -1, floor: 3.01, fall: 0.008, front: 4.7}
];
const [south, north] = ends.map(e => e.z),
 [southFront, northFront] = ends.map(e => e.z + e.sign * e.front);
// The first rows of the plateau. The ground climbs to it in one row of
// squares at each end, and those squares are left out across the bore.
const southStep = south - step,
 northStep = north + step;
const holes = [
 [column(24), column(35), southStep],
 [column(30), column(39), north]
];

// West and east feet of the trench walls, splayed at the southern headwall
// as surveyed. The east feet stand 1.2 m inside the mapped retaining walls
// (OSM 743713297 and 743713298). On the north side the mapped motorway lies
// up to 3 m west of the surveyed trench, so that wall stands 1.6 m outside
// the edge of the lane instead: one ground square behind the lining.
function walls(z: number, isSouth: boolean) {
 if (isSouth)
  return [
   Math.max(2110.5 - 0.2 * (z + 970), 2112.6 - 0.55 * (z - south)),
   Math.min(2125.7, 2125.7 - 0.1883 * (z + 962.5), 2124.2 + 0.45 * (z - south))
  ];
 return [2117.8 - 0.2523 * (z + 994.94), 2132.5 - 0.1822 * Math.min(0, z + 999.8)];
}

// Hold the floor level up to each headwall and keep the walls upright: the
// ground beside the trench takes the level found 4.5 m farther out. Towards
// the edge of the patch the street grades take over again.
export function falaisesGround(x: number, z: number, h: number, at: (x: number, z: number) => number) {
 for (const {z: end, sign, floor, fall} of ends) {
  const along = (z - end) * sign;
  if (along < -0.1 || along > 40) continue;
  const [west, east] = walls(z, sign > 0);
  const t = unit(sign > 0 ? (-951 - z) / 3 : (z + 1009) / 3);
  if (x > west && x < east) return h + t * (floor + fall * (z - end) + (sign > 0 ? 0.033 * (x - 2116) : 0) - h);
  const out = x <= west ? west - x : x - east;
  return out < 4.5 ? h + t * Math.max(0, at(x <= west ? west - 4.5 : east + 4.5, z) - h) : h;
 }
 return h;
}

// Leave out the squares that would close each mouth. The same test serves
// a merged rectangle of w by h squares.
export function falaisesCut(x: number, z: number, w = 1, h = 1) {
 return holes.some(
  ([west, east, top]) =>
   x < east - 0.01 && x + step * w > west + 0.01 && z < top + step - 0.01 && z + step * h > top + 0.01
 );
}

// The mapped axes of the motorway and of the link that joins it from the
// east, and the pavement they share: 7 m of motorway, widened on the east
// by the link until the two have merged, about 11 m inside the cover.
const lane = (z: number) =>
 z >= -969.91
  ? 2117.07 - 0.2472 * (z + 969.91)
  : z >= -991.98
    ? 2117.07 - 0.2451 * (z + 969.91)
    : z >= -994.94
      ? 2122.48 - 0.1689 * (z + 991.98)
      : 2122.98 - 0.2523 * (z + 994.94);
const link = (z: number) => 2119.79 - (z >= -969.73 ? 0.1431 : 0.1209) * (z + 969.73);
const paved = (z: number) => [lane(z) - 3.61, Math.max(lane(z) + 3.61, link(z) + 2.12)];
// The lining: as wide as the trench floor at the southern mouth, 0.8 m
// outside the lane at the northern one, on the lines of the ground squares
// where the plateau starts.
function bore(z: number) {
 const t = unit((southStep - z) / (southStep - northStep)),
  out = 0.2523 * Math.max(0, north - z);
 return [column(24) + t * (column(30) - column(24)) + out, column(35) + t * (column(39) - column(35)) + out];
}
// The floor of both trenches, joined by a straight grade under the cover.
function level(x: number, z: number) {
 const [a, b] = ends,
  tilt = 0.033 * (x - 2116);
 if (z >= south) return a.floor + a.fall * (z - south) + tilt;
 if (z <= north) return b.floor + b.fall * (z - north);
 const t = (south - z) / (south - north);
 return a.floor + tilt + t * (b.floor - a.floor - tilt);
}
// The pavement lies at the height of the mapped roads where they end, and
// dips under their last two metres, which lie on the ground of the trench.
const lift = (z: number) => 0.115 - 0.06 * unit(Math.max(z - south, north - z) / 1.9);
const pavedEnds = [-969, -996];
const clear = 5.2;
const soffit = (z: number) => level(lane(z), z) + clear;

export function falaisesFloor(x: number, y: number, z: number) {
 if (z > southFront || z < northFront) return;
 const [west, east] = bore(z);
 if (x <= west || x >= east) return;
 const h = level(x, z) + lift(z);
 if (y >= h - 1 && y < soffit(z)) return h;
}

// Under each headwall and its slab the trench floor lies about 7 m below
// the roundabout. The slab carries the roads there, so they need no
// retaining face of their own, which would hang into the bore.
export function falaisesSlab(x: number, z: number) {
 return ends.some(({z: end, sign, front}) => {
  const along = (z - end) * sign;
  if (along < -1.4 || along > front + 0.3) return false;
  const [west, east] = walls(end + sign * front, sign > 0);
  return x > west - 1.5 && x < east + 1.5;
 });
}

// A concrete headwall across the trench at each end, with a parapet above
// the level of the roundabout, and the lit lining between the two.
export function falaisesPassage(ground: CameraGround, face: Face) {
 const concrete = new T.Color(0x807d74);
 for (const {z: end, sign, front: ahead} of ends) {
  // The wall stands in front of the mouth, and its slab reaches back over
  // the bank and the squares left out of the ground.
  const front = end + sign * ahead,
   rail = front - sign * 0.35,
   bank = end - sign * 1.1;
  const [west, east] = walls(front, sign > 0),
   [b, c] = bore(front);
  const base = level(lane(front), front) - 0.6,
   lintel = soffit(front);
  const deck = (x: number) => Math.max(ground.height(x, end - sign * 2.5), lintel + 0.8) + 0.04;
  const a = Math.min(west - 1.2, b - 0.8),
   d = east + 1.2;
  // Both jambs, then the lintel, the parapet and the slab behind it, in
  // strips that follow the plateau.
  for (const [u, v] of [
   [a, b],
   [c, d]
  ])
   face([u, base, front], [v, base, front], [v, lintel, front], [u, lintel, front], concrete);
  for (let i = 0; i < 4; i++) {
   const u = a + ((d - a) * i) / 4,
    v = u + (d - a) / 4,
    p = deck(u),
    q = deck(v);
   face([u, lintel, front], [v, lintel, front], [v, q + 1, front], [u, p + 1, front], concrete);
   face([u, p + 1, front], [v, q + 1, front], [v, q + 1, rail], [u, p + 1, rail], concrete);
   face([u, p + 1, rail], [v, q + 1, rail], [v, q, rail], [u, p, rail], concrete);
   face([u, p, rail], [v, q, rail], [v, q, bank], [u, p, bank], concrete);
  }
  for (const u of [a, d]) {
   face([u, base, front], [u, deck(u) + 1, front], [u, deck(u) + 1, rail], [u, base, rail], concrete);
   face([u, base, rail], [u, deck(u), rail], [u, deck(u), bank], [u, base, bank], concrete);
  }
 }
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const stations = [
  southFront,
  pavedEnds[0],
  south,
  southStep,
  -976.5,
  -981.1,
  -987,
  northStep,
  north,
  pavedEnds[1],
  northFront
 ];
 // Daylight reaches about 9 m in from each mouth.
 const light = (z: number) => 1 - 0.4 * unit(Math.min(southFront - z, z - northFront) / 9);
 for (let i = 1; i < stations.length; i++) {
  // Each strip joins two heights across the bore, given from its floor.
  function strip(edge: (z: number) => number[], tint: number, lamp = false) {
   const j = positions.length / 3,
    c = new T.Color(tint);
   for (const z of [stations[i - 1], stations[i]]) {
    const f = lamp ? 1.7 : light(z),
     [u, h, v, k] = edge(z);
    positions.push(u, level(u, z) + h, z, v, level(v, z) + k, z);
    for (let n = 0; n < 2; n++) colors.push(c.r * f, c.g * f, c.b * f);
   }
   indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
  }
  const top = (x: number, z: number) => soffit(z) - level(x, z);
  if (stations[i - 1] <= pavedEnds[0] && stations[i] >= pavedEnds[1]) {
   strip(z => [bore(z)[0], lift(z), paved(z)[0], lift(z)], 0xb5b5ad);
   strip(z => [paved(z)[0], lift(z), paved(z)[1], lift(z)], 0xa9afb1);
   strip(z => [paved(z)[1], lift(z), bore(z)[1], lift(z)], 0xb5b5ad);
  }
  strip(z => [bore(z)[0], top(bore(z)[0], z), bore(z)[1], top(bore(z)[1], z)], 0x9a988f);
  for (const side of [0, 1]) {
   strip(z => [bore(z)[side], -0.6, bore(z)[side], top(bore(z)[side], z)], 0xcfcdc4);
   const x = (z: number) => lane(z) + (side ? 1.9 : -1.9);
   strip(z => [x(z) - 0.09, top(x(z) - 0.09, z) - 0.04, x(z) + 0.09, top(x(z) + 0.09, z) - 0.04], 0xffe9bb, true);
  }
 }
 return tunnelMesh('Nid-du-Crô · Falaises', positions, colors, indices);
}

export const passage: Passage = {
 floor: [44, falaisesFloor],
 portal: [8, ({minX, minZ}) => minX === falaisesPatch.minX && minZ === falaisesPatch.minZ, falaisesCut],
 draw: [33, falaisesPassage, 300]
};
