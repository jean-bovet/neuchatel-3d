import type {Pavements} from './pavements';

// Rue de l'Evole, the steps down to the footbridge (© OpenStreetMap
// contributors, 740725168), at the foot of the street wall. swissALTI3D
// 2021 (© swisstopo) gives the levels and puts the steps 0.5 m on the lake
// side of the mapped line. The wall face and its coping are approximate.
const foot = [-1056.82, 405.58];
const unit = (v: number) => Math.max(0, Math.min(1, v));

// The footbridge (740725167) starts as a stair down the bank, crosses the
// gap behind the house at its foot and carries on over the flat roof. Axis,
// levels and gap: swissSURFACE3D 2025 (© swisstopo). The first 3 m start at
// the drawn landing, up to 0.75 m above the survey.
export const evolePath = [
 [-1056.95, 407],
 [-1056.8, 410],
 [-1056.6, 411.2],
 [-1055.82, 413.4],
 [-1054.75, 415.43]
];
export const evoleTerrace = 11.76;
/** Walking level at a distance down the stair. */
export const evolePathLevel = (d: number) => Math.max(evoleTerrace, d < 3 ? 16.8 - 0.623 * d : 14.93 - 0.54 * (d - 3));
/** The roof in its own axes: metres from its lake corner along the west wall, and in from that wall. */
export const evoleRoof = [-1048.14, 441.23, 0.4669, 0.8843];
const [cornerX, cornerZ, east, south] = evoleRoof;

/** The bench under the stair, the gap behind the house and its foundations. */
function bank(x: number, z: number, h: number) {
 let left = 0,
  walked = 0,
  near = 9,
  level = 0;
 for (let i = 1; i < evolePath.length; i++) {
  const [a, b] = evolePath[i - 1],
   l = Math.hypot(evolePath[i][0] - a, evolePath[i][1] - b),
   dx = (evolePath[i][0] - a) / l,
   dz = (evolePath[i][1] - b) / l,
   t = Math.max(0, Math.min(l, (x - a) * dx + (z - b) * dz)),
   off = Math.hypot(x - a - t * dx, z - b - t * dz);
  if (off < near) {
   near = off;
   left = (x - a) * dz - (z - b) * dx;
   level = evolePathLevel(walked + t);
  }
  walked += l;
 }
 if (near < 0.95) h = Math.min(h, level - 0.27);
 const u = (x - cornerX) * east + (z - cornerZ) * south,
  v = (x - cornerX) * south - (z - cornerZ) * east;
 // West of the gap the bank reaches over the corner of the roof. Its faces
 // lean by an eighth, so that they follow the axes on the 36 cm grid.
 const face = Math.max(-29 - u, 0.3 * Math.max(0, -17.5 - u) - v),
  side = z > 407.3 ? 1.3 - left : 9,
  floor = 9.2 + 0.25 * Math.max(0, -1053 - x) * unit((413 - z) / 2) + 5 * Math.max(0, 409.3 - z);
 if (left > 0.75 || face < side) h = Math.min(h, floor + 8 * Math.max(0, Math.min(face, side)));
 return h;
}
// Walking level at a distance from the foot: a flight, a landing, a flight.
const line = (t: number) => 16.8 + 2.85 * unit(t / 5.4) + 4.4 * unit((t - 7.4) / 7.6) + 2.2 * Math.max(0, -1.9 - t);

export const evoleSteps = {
 way: 740725168,
 minX: -1070,
 minZ: 390,
 width: 40,
 depth: 40,
 columns: 113,
 rows: 113,
 open: false,
 shape(x: number, z: number, h: number) {
  const u = x - foot[0],
   v = z - foot[1],
   t = 0.92973 * u - 0.36823 * v,
   s = 0.36823 * u + 0.92973 * v,
   bed = line(t) - 0.1;
  // Hold the pavement for half a metre beyond its edge, 1.2 m from the line.
  if (s < -0.7 || t > 18.2) return h;
  return s < (t < 0.2 ? 1.2 : 1.75) && t > -2 ? bed : bank(x, z, Math.min(h, bed));
 }
};

export function evoleWall(p: Pavements) {
 p.breakPath();
 for (let t = -4; t <= 15; t++) {
  // The coping laps 5 cm over the pavement edge and stands 2 to 5 cm above it.
  const x = foot[0] + 0.92973 * t - 0.36823 * 1.25,
   z = foot[1] - 0.36823 * t - 0.92973 * 1.25,
   y = 24.283 - 0.0155 * t;
  p.add(x, y - 0.3, z, t, 0.35, 0.883, 0.4, Math.min(-0.2, line(t) - y - 0.2));
 }
 p.breakPath();
}
