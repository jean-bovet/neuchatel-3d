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
}
