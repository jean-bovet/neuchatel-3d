import type {Geography} from '../data/geography';

// Croix-du-Marché stands on two levels. Rue du Château climbs behind a wall
// that starts at Rue du Trésor and is two metres high at the hotel. Heights
// are read from swissALTI3D (2021, 0.5 m) and positions from SWISSIMAGE
// (2023). The four-metre centre grid turns that wall into a slope, so lower
// the ground under it and let the paving carry both surveyed levels.
const table = (rows: number[][], x: number) => {
 let i = 1;
 while (i < rows.length - 1 && x > rows[i][0]) i++;
 const [a, h] = rows[i - 1],
  [b, v] = rows[i];
 return h + (v - h) * Math.max(0, Math.min(1, (x - a) / (b - a)));
};
const upper = [
 [-36, 12.95],
 [-30, 12],
 [-26, 11.35],
 [-22, 10.7],
 [-18, 9.98],
 [-14, 9.3],
 [-10, 8.65],
 [-6, 8.08],
 [-2, 7.6],
 [2, 7.25],
 [8, 7.1]
];
const lower = [
 [-23, 7.15],
 [-19, 7.55],
 [-15, 7.75],
 [-8, 7.85],
 [-5, 7.75],
 [-2, 7.42],
 [2, 7.05],
 [8, 6.98]
];
/** Where the wall ends in the east, and its line across the square. */
export const wallEnd = -7.5;
export const wallLine = (x: number) => -135.4 - (x + 20) * 0.2214;
/** Level of the paving bed. Behind the wall `high` picks the street. */
export function croixLevel(x: number, z: number, high: boolean) {
 const street = table(upper, x),
  square = table(lower, x);
 if (x <= wallEnd) return high ? street : square;
 // East of the wall the two surfaces run together.
 const half = Math.min(3, x - wallEnd),
  t = Math.max(0, Math.min(1, (wallLine(x) + half - z) / (2 * half)));
 return square + (street - square) * t * t * (3 - 2 * t);
}
/** The street behind the wall, for walkers and the camera. */
export function croixStreet(x: number, z: number) {
 if (x < -27 || x > wallEnd || z > wallLine(x) || z < -143.2) return;
 return croixLevel(x, z, true);
}
// Two mapped walking streets end in the square. Its own paving replaces them.
export const croixPath = (id: number | undefined, i: number) =>
 (id === 26480453 && i === 1) || (id === 30692325 && i > 6);
export function gradeCroix(g: Geography) {
 const t = g.coreTerrain!;
 for (const [x, z, y] of [
  [-22, -138, 9],
  [-18, -138, 8],
  [-14, -138, 7.8],
  [-10, -138, 7.7],
  [-22, -134, 7.4],
  [-18, -134, 7.4],
  [-14, -134, 7.5],
  [-10, -134, 7.6],
  [-22, -130, 7.2],
  [-18, -130, 7.4],
  [-14, -130, 7.6],
  [-2, -130, 7.1],
  [-22, -126, 7.2],
  [-18, -126, 7.3],
  [-14, -126, 7.5],
  [-10, -126, 7.6],
  [-6, -126, 7.5],
  [-2, -126, 7.3],
  [2, -126, 6.85],
  [2, -130, 6.85]
 ]) {
  const i = Math.round((z - t.minZ) / 4) * t.columns + Math.round((x - t.minX) / 4);
  t.heights[i] = Math.min(t.heights[i], 429 + y);
 }
}
// Fittings and raised terraces that walkers go around: two ends and a radius.
export const croixEdges = [
 [-20, -135.4, -7.5, -138.2, 0.45],
 [-16.4, -134.5, -13.4, -135.2, 2.2],
 [-19, -124.3, -13, -126.5, 2.2],
 [-13.4, -127, -5, -127.4, 1.6],
 [-3.4, -128.4, 0.8, -128.7, 1.3],
 [-9.6, -135, -9.6, -135, 1.3]
];
