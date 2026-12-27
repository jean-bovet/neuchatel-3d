import type {Pavements} from './pavements';

// Rue de l'Evole, the steps down to the footbridge (© OpenStreetMap
// contributors, 740725168), at the foot of the street wall. swissALTI3D
// 2021 (© swisstopo) gives the levels and puts the steps 0.5 m on the lake
// side of the mapped line. The wall face and its coping are approximate.
const foot = [-1056.82, 405.58];
const unit = (v: number) => Math.max(0, Math.min(1, v));
// Walking level at a distance from the foot: a flight, a landing, a flight.
const line = (t: number) => 16.8 + 2.85 * unit(t / 5.4) + 4.4 * unit((t - 7.4) / 7.6) + 2.2 * Math.max(0, -1.9 - t);

export const evoleSteps = {
 way: 740725168,
 minX: -1070,
 minZ: 390,
 width: 40,
 depth: 20,
 columns: 113,
 rows: 57,
 open: false,
 shape(x: number, z: number, h: number) {
  const u = x - foot[0],
   v = z - foot[1],
   t = 0.92973 * u - 0.36823 * v,
   s = 0.36823 * u + 0.92973 * v,
   bed = line(t) - 0.1;
  // Hold the pavement for half a metre beyond its edge, 1.2 m from the line.
  if (s < -0.7 || t > 18.2) return h;
  return s < 1.75 && t > -2 ? bed : Math.min(h, bed);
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
