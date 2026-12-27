import * as T from 'three';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// Nid-du-Crô: the motorway runs under the roundabout of Route des Falaises
// in a trench with upright walls, covered for about 27 m (OSM 40388444,
// 40388446 and 1394048674). The 2 m survey gives the floor, the walls and
// the plateau. The headwalls and their openings are interpreted. The mapped
// roundabout and its northern arm overlap the mapped motorway by up to
// 2.4 m, so the northern headwall stands about 3 m north of the surveyed
// edge, in front of both, and its slab covers the overlap.
// The patch of fine ground around both ends, on the 20 m squares.
export const falaisesPatch = {minX: 2090, minZ: -1010, width: 60, depth: 60, columns: 64, rows: 64};
const row = (j: number) => falaisesPatch.minZ + (j * falaisesPatch.depth) / (falaisesPatch.rows - 1);
// Each end: the last row of the floor (behind the mapped end of the lanes),
// the side of the open trench, the floor there, its fall along the trench,
// how far in front of that row the dark of the covered section starts, and
// how far the western jamb reaches into the trench.
const ends = [
 {z: row(41), sign: 1, floor: 2.62, fall: -0.0118, mouth: 0.05, jamb: 1},
 {z: row(17), sign: -1, floor: 3.01, fall: 0.008, mouth: 2.7, jamb: 3.1}
];

// West and east feet of the trench walls, splayed at the southern headwall
// as surveyed. The east feet stand 1.2 m inside the mapped retaining walls
// (OSM 743713297 and 743713298). On the north side the mapped motorway lies
// up to 3 m west of the surveyed trench, so that wall stands a metre outside
// the edge of the lane instead.
function walls(z: number, south: boolean) {
 const end = ends[south ? 0 : 1].z;
 if (south)
  return [
   Math.max(2110.5 - 0.2 * (z + 970), 2112.6 - 0.55 * (z - end)),
   Math.min(2125.7, 2125.7 - 0.1883 * (z + 962.5), 2124.2 + 0.45 * (z - end))
  ];
 return [2118.48 - 0.2523 * (z + 994.94), 2132.5 - 0.1822 * Math.min(0, z + 999.8)];
}
const unit = (v: number) => Math.min(1, Math.max(0, v));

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

// A concrete headwall across the trench at each end, with one opening as
// wide as the trench and a parapet above the level of the roundabout.
export function falaisesPortals(height: (x: number, z: number) => number, face: Face) {
 const concrete = new T.Color(0x807d74),
  lining = new T.Color(0x5d5b55),
  dark = new T.Color(0x292826);
 for (const {z: end, sign, mouth, jamb} of ends) {
  // The ground climbs to the plateau behind the last floor row. The wall
  // stands 2 m in front of the mouth, and its slab reaches back over the bank.
  const back = end + sign * mouth,
   front = back + sign * 2,
   rail = front - sign * 0.35,
   bank = end - sign * 1.1;
  const [west, east] = walls(front, sign > 0),
   [inner, outer] = walls(end, sign > 0);
  const base = Math.min(height(west + 1.5, front), height(east - 1.5, front)) - 0.4,
   lintel = base + 5.6;
  const deck = (x: number) => Math.max(height(x, end - sign * 2.5), lintel + 0.8) + 0.04;
  const a = west - 1.2,
   b = inner + jamb,
   c = outer - 1,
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
  // The shaded mouth: reveals, soffit and the dark of the covered section.
  for (const u of [b, c]) face([u, base, front], [u, lintel, front], [u, lintel, back], [u, base, back], lining);
  face([b, lintel, front], [c, lintel, front], [c, lintel, back], [b, lintel, back], lining);
  face([b, base, back], [c, base, back], [c, lintel, back], [b, lintel, back], dark);
 }
}
