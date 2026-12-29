import type {TerrainGrid} from '../data/geography';

// OpenStreetMap 40703471, stopping at the two covered reaches.
// Local east, south, estimated water surface and top of quay.
export const river = [
 [-1977.97, 762.52, 15.15, 18.85],
 [-1971.57, 776.68, 14.58, 18.38],
 [-1963.14, 793.24, 13.85, 17.75],
 [-1943.72, 815.76, 12.85, 16.42]
];

// The 20 m grid straddles both banks. Lower only the bed supports,
// before the 2 m district feather is computed, to keep their seam closed.
export function channelBed(t: TerrainGrid) {
 for (const [x, z, h] of [
  [-1990, 750, 15],
  [-1970, 750, 15],
  [-1990, 770, 14],
  [-1970, 770, 13.7],
  [-1950, 770, 13.6],
  [-1970, 790, 13],
  [-1950, 790, 12.8],
  [-1970, 810, 16.4],
  [-1950, 810, 11.7],
  [-1930, 810, 12.3],
  [-1950, 830, 12.1],
  // Keep the lower lane beneath the road deck, not on its embankment.
  [-1950, 850, 14.6],
  [-1930, 850, 13.1],
  [-1910, 850, 13],
  [-1930, 870, 13.1],
  [-2010, 750, 19.4]
 ]) {
  const i = ((x - t.minX) * (t.columns - 1)) / t.width,
   j = ((z - t.minZ) * (t.rows - 1)) / t.depth;
  t.heights[j * t.columns + i] = 429 + h;
 }
}

export function channelInset(t: TerrainGrid) {
 for (let i = 0; i < t.heights.length; i++) {
  const x = t.minX + (i % t.columns) * 2,
   z = t.minZ + Math.floor(i / t.columns) * 2;
  if (x < -1988 || z > 820) continue;
  for (let j = 1; j < river.length; j++) {
   const [a, b, h, deck] = river[j - 1],
    [c, d, end, lip] = river[j];
   const dx = c - a,
    dz = d - b;
   const f = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
   const distance = Math.hypot(x - a - f * dx, z - b - f * dz);
   if (distance > 10) continue;
   const limit = distance < 4.9 ? h + (end - h) * f - 0.55 : deck + (lip - deck) * f - 0.32;
   t.heights[i] = Math.min(t.heights[i], 429 + limit);
  }
 }
 // At the south corner of the house beside the lane, these samples of the
 // survey take in the building and stood up to 1 m over Rue des Usines. Seat
 // them just under the street, between its level and that of the yard.
 for (const [x, z, h] of [
  [-1978, 796, 17.9],
  [-1976, 796, 17.82],
  [-1978, 798, 17.95],
  [-1976, 798, 17.72],
  [-1974, 798, 17.72],
  [-1976, 800, 17.76],
  [-1974, 800, 17.62]
 ]) {
  const i = ((z - t.minZ) / 2) * t.columns + (x - t.minX) / 2;
  t.heights[i] = Math.min(t.heights[i], 429 + h);
 }
}

// The low annex of the tower at the corner of Rue des Battieux and Rue du
// Clos-de-Serrières (swissBUILDINGS3D 296F5884) is built into the slope: its
// flat roof is level with the ground behind it, 5 m above the street corner.
// The surveyed ground climbs to that roof across the annex itself, and the
// blend into the 20 m valley grid left a pit up to 6 m deep between the annex
// and Battieux. Both showed through its street walls. Hold the ground at
// street level under the annex and on the forecourt in front of it, so that
// the climb is hidden inside the walls. Outline from the survey, levels from
// the surveyed street heights of Battieux (30.86 m to 27.33 m over its last
// 30 m) and of Clos: an approximation of the forecourt.
const annex = [
 [-1965.4, 855.2],
 [-1971.3, 840.9],
 [-1974.6, 842.3],
 [-1972.4, 847.4],
 [-1985.4, 852.8],
 [-1980.9, 863.8],
 [-1980.5, 863.6],
 [-1981.3, 861.8]
];
const reach = (x: number, z: number, [a, b]: number[], [c, d]: number[]) => {
 const dx = c - a,
  dz = d - b,
  t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
 return Math.hypot(x - a - t * dx, z - b - t * dz);
};
export function annexBed(t: TerrainGrid) {
 const [corner, north] = annex,
  west = annex.at(-1)!,
  clos = 27.6;
 for (let z = 834; z <= 868; z += 2)
  for (let x = -1990; x <= -1952; x += 2) {
   // Metres along Battieux from (-1965.25, 834.71) and to the west of it.
   const s = 0.504 * (x + 1965.25) + 0.864 * (z - 834.71),
    side = -0.864 * (x + 1965.25) + 0.504 * (z - 834.71);
   const street = Math.max(27.3, s < 21.5 ? 30.81 - 0.14 * Math.max(0, s) : 27.8 - 0.07 * (s - 21.5));
   let inside = false;
   annex.forEach(([a, b], i) => {
    const [c, d] = annex[(i + 1) % annex.length];
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) inside = !inside;
   });
   const south = reach(x, z, corner, west),
    east = reach(x, z, corner, north);
   const i = ((z - t.minZ) / 2) * t.columns + (x - t.minX) / 2;
   if (inside) t.heights[i] = 429 + (south < east ? clos : street);
   // The inset then levels Battieux from the ground on its centreline:
   // hold the squares that carry it too, 3 m beyond.
   else if (side > -3 && side < 14 && s > 1.5 && z < 859 && east < 13) t.heights[i] = 429 + street;
   else if (south < 2.5) t.heights[i] = Math.min(t.heights[i], 429 + clos + 0.1);
  }
}
