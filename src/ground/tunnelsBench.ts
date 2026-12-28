import type {Geography, TerrainGrid} from '../data/geography';

// Rue des Tunnels runs level across up to the wall above the A5, about 4 m
// south of its centre (swissALTI3D, SWISSIMAGE). The 2 m ground began that bank
// under the asphalt and tilted it. Hold the two rows of points beneath the
// south lane at the surveyed centre heights of the street, and start the bank
// at the edge of the asphalt. The shared edge of the area stays as it is.
export function tunnelsBench(tile: TerrainGrid, roads: Geography['roads']) {
 const {points, rim} = roads.find(r => r.id === 39267344) ?? {};
 // A copy of the map saved by an earlier version may not hold the heights.
 if (!points || rim?.length !== points.length) return;
 const {heights, columns, minX, minZ} = tile;
 for (let x = -1434; x <= -1392; x += 2) {
  const i = points.findIndex(p => p[0] <= x);
  if (i < 1) continue;
  const [a, b] = points[i - 1],
   [u, v] = points[i],
   t = (x - u) / (a - u),
   level = 429 + rim[i] + t * (rim[i - 1] - rim[i]);
  const k = ((186 - minZ) / 2) * columns + (x - minX) / 2,
   low = k + columns,
   crest = low + columns;
  // The steeper bank would bare the edge of the ramp tunnel's roof. Raise its
  // crest just enough to cover it, an approximation. West of it the ramp is open.
  if (x > -1434 && x < -1400) heights[crest] += 0.2 + 0.38 * Math.max(0, Math.min(1, (-1416 - x) / 4));
  // Farther west the asphalt ends up to 0.45 m beyond the second row. Lower
  // that row until the bank passes the edge of the asphalt at street level.
  const past = Math.max(0, v + t * (b - v) + 3.5 - 188) / 2;
  heights[k] = Math.min(heights[k], level);
  heights[low] = Math.min(heights[low], level, (level - past * heights[crest]) / (1 - past));
 }
}
